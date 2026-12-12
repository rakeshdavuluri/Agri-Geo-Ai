import os
import tempfile
import atexit

# Establish isolated test database before importing Flask app
test_db_fd, test_db_path = tempfile.mkstemp(prefix="test_auth_", suffix=".db")
os.close(test_db_fd)
os.environ["DATABASE_PATH"] = test_db_path


def cleanup_test_db():
    if os.path.exists(test_db_path):
        try:
            os.remove(test_db_path)
        except OSError:
            pass


atexit.register(cleanup_test_db)

from app import app
from models.farm_model import init_db


def test_auth_and_ownership():
    print(f"Running backend auth tests on isolated database: {test_db_path}")
    init_db()
    client = app.test_client()

    print("\n--- Test 1: Health check ---")
    res = client.get("/")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "online"
    print("[PASS] Health check passed")

    print("\n--- Test 2: Unauthenticated access to private farm endpoint ---")
    res = client.get("/api/farm")
    assert res.status_code == 401
    assert "Authentication required" in res.get_json()["error"]
    print("[PASS] Unauthenticated access correctly rejected with 401")

    print("\n--- Test 3: Register dynamic test farmer (Farmer Alpha) ---")
    email_alpha = "farmer.alpha@isolatedtest.org"
    res = client.post("/api/auth/register", json={
        "farmerName": "Farmer Alpha",
        "email": email_alpha,
        "password": "PasswordAlpha!123",
        "phone": "+91 98000 11111",
        "farmName": "Alpha Paddy Estate",
        "cropType": "Paddy - Sona Masoori",
        "fieldSizeAcres": 5.0,
        "latitude": 18.4386,
        "longitude": 79.1288
    })
    assert res.status_code == 201
    alpha_reg = res.get_json()
    assert alpha_reg["success"] is True
    assert alpha_reg["user"]["email"] == email_alpha
    assert alpha_reg["user"]["farmerName"] == "Farmer Alpha"
    assert alpha_reg["user"]["id"].startswith("user-")
    alpha_user_id = alpha_reg["user"]["id"]
    alpha_farm_id = alpha_reg["farm"]["id"]
    alpha_csrf = alpha_reg["csrfToken"]
    print(f"[PASS] Farmer Alpha registered successfully with ID {alpha_user_id}")

    print("\n--- Test 4: Register second dynamic test farmer (Farmer Beta) ---")
    client_beta = app.test_client()
    email_beta = "farmer.beta@isolatedtest.org"
    res = client_beta.post("/api/auth/register", json={
        "farmerName": "Farmer Beta",
        "email": email_beta,
        "password": "PasswordBeta!456",
        "phone": "+91 98000 22222",
        "farmName": "Beta Paddy Farm",
        "cropType": "Paddy - Basmati 1121",
        "fieldSizeAcres": 7.0,
        "latitude": 29.6857,
        "longitude": 76.9905
    })
    assert res.status_code == 201
    beta_reg = res.get_json()
    beta_user_id = beta_reg["user"]["id"]
    beta_farm_id = beta_reg["farm"]["id"]
    print(f"[PASS] Farmer Beta registered successfully with ID {beta_user_id}")

    print("\n--- Test 5: Rejection of bad password ---")
    res = client.post("/api/auth/login", json={
        "email": email_alpha,
        "password": "wrongpassword"
    })
    assert res.status_code == 401
    assert "Invalid email address or password" in res.get_json()["error"]
    print("[PASS] Bad password rejected with 401")

    print("\n--- Test 6: Valid login for Farmer Alpha ---")
    res = client.post("/api/auth/login", json={
        "email": email_alpha,
        "password": "PasswordAlpha!123"
    })
    assert res.status_code == 200
    login_data = res.get_json()
    assert login_data["success"] is True
    assert login_data["user"]["email"] == email_alpha
    assert login_data["user"]["farmerName"] == "Farmer Alpha"
    csrf_token = login_data["csrfToken"]
    assert csrf_token is not None
    print(f"[PASS] Login successful. CSRF token: {csrf_token[:8]}...")

    print("\n--- Test 7: Access own farm data as Farmer Alpha ---")
    res = client.get("/api/farm")
    assert res.status_code == 200
    farms_data = res.get_json()
    assert farms_data["status"] == "success"
    assert len(farms_data["farms"]) == 1
    assert farms_data["farms"][0]["id"] == alpha_farm_id
    print("[PASS] Farmer Alpha only sees their own farm")

    print("\n--- Test 8: Cross-farmer ownership check (Alpha trying to access Beta's farm) ---")
    res = client.get(f"/api/farm/{beta_farm_id}")
    assert res.status_code == 403
    assert "Access denied" in res.get_json()["error"]
    print("[PASS] Cross-farmer access denied with 403 Forbidden")

    print("\n--- Test 9: State-changing request without CSRF token ---")
    res = client.post("/api/farm-location", json={
        "latitude": 18.5,
        "longitude": 79.2,
        "locationName": "Updated Plot"
    })
    assert res.status_code == 403
    assert "CSRF token" in res.get_json()["error"]
    print("[PASS] State-changing request without CSRF rejected with 403")

    print("\n--- Test 10: State-changing request WITH valid CSRF token ---")
    res = client.post(
        "/api/farm-location",
        json={"latitude": 18.51, "longitude": 79.22, "locationName": "Updated Plot via CSRF"},
        headers={"X-CSRF-Token": csrf_token}
    )
    assert res.status_code == 200
    assert res.get_json()["success"] is True
    print("[PASS] State-changing request with valid CSRF succeeded (200 OK)")

    print("\n--- Test 11: Session restoration via /api/auth/me ---")
    res = client.get("/api/auth/me")
    assert res.status_code == 200
    me_data = res.get_json()
    assert me_data["user"]["email"] == email_alpha
    assert me_data["user"]["farmerName"] == "Farmer Alpha"
    print("[PASS] Session restored successfully via /api/auth/me")

    print("\n--- Test 12: Logout and session invalidation ---")
    res = client.post("/api/auth/logout")
    assert res.status_code == 200
    res = client.get("/api/farm")
    assert res.status_code == 401
    res = client.get("/api/auth/me")
    assert res.status_code == 401
    print("[PASS] Session terminated on logout; subsequent requests return 401")

    print("\n--- Test 13: Duplicate registration rejected ---")
    res = client.post("/api/auth/register", json={
        "farmerName": "Duplicate Alpha",
        "email": email_alpha,
        "password": "somepassword123",
        "farmName": "Duplicate Plot"
    })
    assert res.status_code == 409
    assert "already exists" in res.get_json()["error"]
    print("[PASS] Duplicate email registration rejected with 409 Conflict")

    print("\n--- ALL BACKEND AUTH & OWNERSHIP TESTS PASSED ON ISOLATED DATABASE! ---")


if __name__ == "__main__":
    try:
        test_auth_and_ownership()
    finally:
        cleanup_test_db()
