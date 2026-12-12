import os
import sys
import time
import tempfile
import subprocess
import requests


def run_isolated_live_test():
    # 1. Derive paths dynamically from this test file's location
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    app_py = os.path.join(backend_dir, "app.py")
    if not os.path.isfile(app_py):
        raise RuntimeError(f"app.py not found at {app_py}")

    # 2. Create isolated temporary database file
    temp_db_fd, temp_db_path = tempfile.mkstemp(prefix="live_isolated_test_", suffix=".db")
    os.close(temp_db_fd)

    # 3. Choose dedicated isolated test port to prevent collision with dev server
    test_port = 8001
    base_url = f"http://127.0.0.1:{test_port}"

    # 4. Prepare environment with DATABASE_PATH and PORT
    env = os.environ.copy()
    env["DATABASE_PATH"] = temp_db_path
    env["PORT"] = str(test_port)

    print(f"=== Starting Isolated Live Flask Test ===")
    print(f"Backend directory: {backend_dir}")
    print(f"Isolated test database: {temp_db_path}")
    print(f"Target test URL: {base_url}\n")

    flask_proc = None
    try:
        # Spawn Flask subprocess with isolated environment
        flask_proc = subprocess.Popen(
            [sys.executable, "app.py"],
            cwd=backend_dir,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )

        # Wait for Flask to boot and respond on port 8001
        for _ in range(30):
            try:
                r = requests.get(f"{base_url}/", timeout=1)
                if r.status_code == 200:
                    print("Flask server responded 200 OK to health check.\n")
                    break
            except Exception:
                time.sleep(0.5)
        else:
            stderr_out = ""
            if flask_proc.poll() is not None:
                _, stderr_out = flask_proc.communicate()
            raise RuntimeError(f"Flask server failed to start within 15 seconds. Details: {stderr_out}")

        # -------------------------------------------------------------
        # Live Test Execution (All assertions against isolated instance)
        # -------------------------------------------------------------

        # Test 1: Health check
        res = requests.get(f"{base_url}/")
        assert res.status_code == 200
        assert res.json()["status"] == "online"
        print("[PASS] 1. Health check (GET /) returned 200 OK")

        # Test 2: Unauthenticated request to protected endpoint
        res = requests.get(f"{base_url}/api/farm")
        assert res.status_code == 401
        assert "Authentication required" in res.json().get("error", "")
        print("[PASS] 2. Unauthenticated request to /api/farm rejected with 401 Unauthorized")

        # Test 3: Register dynamic test farmer A (no hardcoded demo credentials)
        session_a = requests.Session()
        ts = int(time.time())
        email_a = f"farmer.alpha.{ts}@isolateddomain.test"
        res = session_a.post(f"{base_url}/api/auth/register", json={
            "farmerName": "Farmer Alpha",
            "email": email_a,
            "password": "PasswordAlpha!123",
            "phone": "+91 97000 11111",
            "farmName": "Alpha Paddy Plot",
            "cropType": "Paddy - Sona Masoori (BPT 5204)",
            "fieldSizeAcres": 6.5,
            "latitude": 18.4386,
            "longitude": 79.1288
        })
        assert res.status_code == 201, f"Expected 201, got {res.status_code}: {res.text}"
        data_a = res.json()
        assert data_a["success"] is True
        assert data_a["user"]["email"] == email_a
        assert data_a["user"]["farmerName"] == "Farmer Alpha"
        assert data_a["user"]["id"].startswith("user-")
        user_a_id = data_a["user"]["id"]
        farm_a_id = data_a["farm"]["id"]
        csrf_token_a = data_a.get("csrfToken")
        assert csrf_token_a is not None
        print(f"[PASS] 3. Registration of Farmer Alpha succeeded with user ID {user_a_id} and farm ID {farm_a_id} (201 Created)")

        # Test 4: Register dynamic test farmer B
        session_b = requests.Session()
        email_b = f"farmer.beta.{ts}@isolateddomain.test"
        res = session_b.post(f"{base_url}/api/auth/register", json={
            "farmerName": "Farmer Beta",
            "email": email_b,
            "password": "PasswordBeta!456",
            "phone": "+91 97000 22222",
            "farmName": "Beta Paddy Farm",
            "cropType": "Paddy - Basmati 1121",
            "fieldSizeAcres": 8.0,
            "latitude": 29.6857,
            "longitude": 76.9905
        })
        assert res.status_code == 201, f"Expected 201, got {res.status_code}: {res.text}"
        data_b = res.json()
        user_b_id = data_b["user"]["id"]
        farm_b_id = data_b["farm"]["id"]
        print(f"[PASS] 4. Registration of Farmer Beta succeeded with user ID {user_b_id} and farm ID {farm_b_id} (201 Created)")

        # Test 5: Login with invalid credentials rejected
        login_session = requests.Session()
        res = login_session.post(f"{base_url}/api/auth/login", json={
            "email": email_a,
            "password": "wrong_password_attempt"
        })
        assert res.status_code == 401
        assert "Invalid email address or password" in res.json().get("error", "")
        print("[PASS] 5. Login with invalid password rejected with 401 Unauthorized")

        # Test 6: Valid login for Farmer Alpha
        res = login_session.post(f"{base_url}/api/auth/login", json={
            "email": email_a,
            "password": "PasswordAlpha!123"
        })
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        login_resp = res.json()
        assert login_resp["success"] is True
        assert login_resp["user"]["email"] == email_a
        assert login_resp["user"]["farmerName"] == "Farmer Alpha"
        csrf_token_login = login_resp.get("csrfToken")
        assert csrf_token_login is not None
        print(f"[PASS] 6. Login successful for Farmer Alpha with CSRF token {csrf_token_login[:8]}... (200 OK)")

        # Test 7: Current-session retrieval (/api/auth/me)
        res = login_session.get(f"{base_url}/api/auth/me")
        assert res.status_code == 200
        me_resp = res.json()
        assert me_resp["authenticated"] is True
        assert me_resp["user"]["email"] == email_a
        assert me_resp["user"]["farmerName"] == "Farmer Alpha"
        print("[PASS] 7. Current-session retrieval (/api/auth/me) verified (200 OK)")

        # Test 8: Farmer Alpha can only access their own farm
        res = login_session.get(f"{base_url}/api/farm")
        assert res.status_code == 200
        farms_resp = res.json()
        assert farms_resp["status"] == "success"
        assert farms_resp["count"] == 1
        assert farms_resp["farms"][0]["id"] == farm_a_id
        print(f"[PASS] 8. Own farm listing returned only Farmer Alpha's farm {farm_a_id} (200 OK)")

        # Test 9: Cross-farmer authorization check (Farmer Alpha trying to access Farmer Beta's farm)
        res = login_session.get(f"{base_url}/api/farm/{farm_b_id}")
        assert res.status_code == 403
        assert "Access denied" in res.json().get("error", "")
        print(f"[PASS] 9. Cross-farmer access (Alpha attempting to access Beta's farm {farm_b_id}) denied with 403 Forbidden")

        # Test 10: State-changing request without CSRF token
        res = login_session.post(f"{base_url}/api/farm-location", json={
            "latitude": 18.5,
            "longitude": 79.2,
            "locationName": "Illegal CSRF update"
        })
        assert res.status_code == 403
        assert "CSRF token" in res.json().get("error", "")
        print("[PASS] 10. State-changing request without CSRF header rejected with 403 Forbidden")

        # Test 11: State-changing request with valid CSRF token
        res = login_session.post(
            f"{base_url}/api/farm-location",
            json={"latitude": 18.4386, "longitude": 79.1288, "locationName": "Updated Alpha Plot"},
            headers={"X-CSRF-Token": csrf_token_login}
        )
        assert res.status_code == 200
        assert res.json()["success"] is True
        print("[PASS] 11. State-changing request with valid CSRF header succeeded (200 OK)")

        # Test 12: Logout
        res = login_session.post(f"{base_url}/api/auth/logout")
        assert res.status_code == 200
        assert res.json()["success"] is True
        print("[PASS] 12. Logout request succeeded (200 OK)")

        # Test 13: Verify session invalidation after logout
        res = login_session.get(f"{base_url}/api/auth/me")
        assert res.status_code == 401
        res2 = login_session.get(f"{base_url}/api/farm")
        assert res2.status_code == 401
        print("[PASS] 13. Session invalidation confirmed: subsequent requests returned 401 Unauthorized")

        # Test 14: Duplicate email registration rejected
        res = requests.post(f"{base_url}/api/auth/register", json={
            "farmerName": "Duplicate Attempt",
            "email": email_a,
            "password": "AnotherPassword!789",
            "farmName": "Duplicate Plot"
        })
        assert res.status_code == 409
        assert "already exists" in res.json().get("error", "")
        print("[PASS] 14. Duplicate email registration rejected with 409 Conflict")

        print("\n>>> ALL 14 ISOLATED LIVE HTTP CHECKS PASSED SUCCESSFULLY! <<<")

    finally:
        # Teardown: terminate Flask subprocess and remove isolated test database
        if flask_proc is not None:
            print("\nTerminating isolated Flask test server...")
            flask_proc.terminate()
            try:
                flask_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                flask_proc.kill()
                flask_proc.wait()
            print("Flask test server stopped.")

        if os.path.exists(temp_db_path):
            try:
                os.remove(temp_db_path)
                print(f"Isolated test database cleanly removed: {temp_db_path}")
            except OSError as e:
                print(f"Notice: Could not remove temporary test database: {e}")


if __name__ == "__main__":
    run_isolated_live_test()
