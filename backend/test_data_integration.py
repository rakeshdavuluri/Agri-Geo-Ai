"""
Agri Geo AI - Real User Data & Complete Database Integration Verification Suite
Strictly verifies:
1. A newly registered farmer's profile and farm are saved in SQLite.
2. The farmer's data remains available after a page refresh (/api/auth/me) and backend restart.
3. Two different farmers see only their own farm information and history.
4. Existing demo farms and relationships remain intact (user-1, user-2, user-3, farm-1, farm-2, farm-3).
5. Satellite analysis and prediction history are persisted correctly in farm_monitoring_history.
6. Backend ownership checks reject cross-farmer access (view, history, update, analysis).

CRITICAL REQUIREMENT:
Runs strictly on an ISOLATED temporary SQLite database via DATABASE_PATH.
Production database.db is NEVER touched or modified.
"""

import os
import sys
import tempfile
import sqlite3
import unittest
from datetime import datetime, timezone

# Create an isolated temporary database
temp_fd, temp_db_path = tempfile.mkstemp(prefix="verify_data_integration_", suffix=".db")
os.close(temp_fd)
os.environ["DATABASE_PATH"] = temp_db_path

# Import application components after setting DATABASE_PATH
from app import app
from models.farm_model import (
    init_db,
    get_db_connection,
    get_user_by_email,
    get_farm_by_id,
    get_farm_history
)


class TestRealUserDataIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_db()
        cls.client = app.test_client()

    @classmethod
    def tearDownClass(cls):
        if os.path.exists(temp_db_path):
            try:
                os.remove(temp_db_path)
            except OSError:
                pass

    def test_01_newly_registered_farmer_profile_and_farm_saved_in_sqlite(self):
        """1. A newly registered farmer's profile and farm are saved in SQLite."""
        resp = self.client.post("/api/auth/register", json={
            "farmerName": "Kavita Reddy",
            "email": "kavita.reddy@telanganafarm.org",
            "password": "Password123!",
            "phone": "+91 99887 76655",
            "farmName": "Reddy Paddy Estate",
            "cropType": "Paddy - Sona Masoori (BPT 5204)",
            "cropStage": "Vegetative Stage",
            "fieldSizeAcres": 6.0,
            "address": "Karimnagar District, Telangana",
            "pincode": "505001",
            "latitude": 18.4386,
            "longitude": 79.1288
        })
        self.assertEqual(resp.status_code, 201)
        data = resp.get_json()
        self.assertTrue(data["success"])
        farmer_id = data["user"]["id"]
        farm_id = data["farm"]["id"]

        # Verify directly in SQLite database
        conn = get_db_connection()
        c = conn.cursor()

        # Check user record
        c.execute("SELECT id, email, farmer_name, phone FROM users WHERE id = ?", (farmer_id,))
        user_row = c.fetchone()
        self.assertIsNotNone(user_row, "User record must be present in SQLite users table.")
        self.assertEqual(user_row["email"], "kavita.reddy@telanganafarm.org")
        self.assertEqual(user_row["farmer_name"], "Kavita Reddy")

        # Check farm record
        c.execute("SELECT id, user_id, farmer_name, farm_name, crop_type, latitude, longitude, area FROM farms WHERE id = ?", (farm_id,))
        farm_row = c.fetchone()
        self.assertIsNotNone(farm_row, "Farm record must be present in SQLite farms table.")
        self.assertEqual(farm_row["user_id"], farmer_id, "Farm user_id must link to farmer.")
        self.assertEqual(farm_row["farm_name"], "Reddy Paddy Estate")
        self.assertAlmostEqual(farm_row["latitude"], 18.4386, places=3)
        self.assertAlmostEqual(farm_row["longitude"], 79.1288, places=3)

        # Check initial baseline monitoring history record
        c.execute("SELECT id, farm_id, ndvi, ndwi, evi, health_status FROM farm_monitoring_history WHERE farm_id = ?", (farm_id,))
        history_row = c.fetchone()
        self.assertIsNotNone(history_row, "Initial baseline record must be saved in farm_monitoring_history.")
        self.assertEqual(history_row["health_status"], "Healthy")

        conn.close()

    def test_02_farmer_data_available_after_page_refresh_and_backend_restart(self):
        """2. The farmer's data remains available after a page refresh and backend restart."""
        # Log in as Kavita Reddy to get an authenticated session
        login_resp = self.client.post("/api/auth/login", json={
            "email": "kavita.reddy@telanganafarm.org",
            "password": "Password123!"
        })
        self.assertEqual(login_resp.status_code, 200)
        login_data = login_resp.get_json()
        farm_id = login_data["farm"]["id"]
        csrf = login_data["csrfToken"]

        # Update farm location
        update_resp = self.client.post("/api/farm-location", json={
            "latitude": 18.6725,
            "longitude": 78.0941,
            "locationName": "Nizamabad Agricultural Zone, Telangana",
            "farmId": farm_id
        }, headers={"X-CSRF-Token": csrf})
        self.assertEqual(update_resp.status_code, 200)

        # --- A. PAGE REFRESH TEST (/api/auth/me) ---
        # Simulate browser refresh where frontend requests current session profile & farms
        refresh_resp = self.client.get("/api/auth/me")
        self.assertEqual(refresh_resp.status_code, 200)
        refresh_data = refresh_resp.get_json()
        self.assertTrue(refresh_data["authenticated"])
        self.assertEqual(refresh_data["user"]["farmerName"], "Kavita Reddy")
        self.assertEqual(refresh_data["farm"]["id"], farm_id)
        self.assertAlmostEqual(refresh_data["farm"]["location"]["lat"], 18.6725, places=3)
        self.assertEqual(refresh_data["farm"]["location"]["address"], "Nizamabad Agricultural Zone, Telangana")

        # --- B. BACKEND RESTART TEST ---
        # Simulate complete server restart: create a new SQLite connection from scratch
        # to the same DATABASE_PATH and verify user, farm, and session survive
        conn = sqlite3.connect(temp_db_path)
        conn.row_factory = sqlite3.Row
        c = conn.cursor()

        c.execute("SELECT * FROM users WHERE email = ?", ("kavita.reddy@telanganafarm.org",))
        restarted_user = c.fetchone()
        self.assertIsNotNone(restarted_user, "User profile must survive backend restart.")
        self.assertEqual(restarted_user["farmer_name"], "Kavita Reddy")

        c.execute("SELECT * FROM farms WHERE id = ?", (farm_id,))
        restarted_farm = c.fetchone()
        self.assertIsNotNone(restarted_farm, "Farm record must survive backend restart.")
        self.assertAlmostEqual(restarted_farm["latitude"], 18.6725, places=3)
        self.assertEqual(restarted_farm["address"], "Nizamabad Agricultural Zone, Telangana")

        # Check session is still valid in database
        c.execute("SELECT * FROM sessions WHERE user_id = ?", (restarted_user["id"],))
        sess = c.fetchone()
        self.assertIsNotNone(sess, "Session must survive backend restart in SQLite sessions table.")

        conn.close()

    def test_03_two_different_farmers_see_only_their_own_farm_and_history(self):
        """3. Two different farmers see only their own farm information and history."""
        # Register Farmer B (Harpreet Singh, Punjab)
        resp_b = self.client.post("/api/auth/register", json={
            "farmerName": "Harpreet Singh",
            "email": "harpreet.singh@punjabkrishi.in",
            "password": "Password123!",
            "phone": "+91 91234 43210",
            "farmName": "Singh Golden Paddy Fields",
            "cropType": "Paddy - Basmati 1121",
            "cropStage": "Flowering Stage",
            "fieldSizeAcres": 10.5,
            "address": "Amritsar District, Punjab",
            "pincode": "143001",
            "latitude": 31.6340,
            "longitude": 74.8723
        })
        self.assertEqual(resp_b.status_code, 201)
        farm_b_id = resp_b.get_json()["farm"]["id"]

        # 1. Login as Farmer B -> verify sees only Singh Golden Paddy Fields
        login_b = self.client.post("/api/auth/login", json={
            "email": "harpreet.singh@punjabkrishi.in",
            "password": "Password123!"
        })
        self.assertEqual(login_b.status_code, 200)
        data_b = login_b.get_json()
        self.assertEqual(len(data_b["farms"]), 1)
        self.assertEqual(data_b["farms"][0]["farmerName"], "Harpreet Singh")
        self.assertEqual(data_b["farms"][0]["farmName"], "Singh Golden Paddy Fields")

        # GET /api/farm as Farmer B
        farms_b_res = self.client.get("/api/farm")
        self.assertEqual(farms_b_res.status_code, 200)
        self.assertEqual(len(farms_b_res.get_json()["farms"]), 1)
        self.assertEqual(farms_b_res.get_json()["farms"][0]["id"], farm_b_id)

        # 2. Login as Farmer A -> verify sees only Reddy Paddy Estate
        login_a = self.client.post("/api/auth/login", json={
            "email": "kavita.reddy@telanganafarm.org",
            "password": "Password123!"
        })
        self.assertEqual(login_a.status_code, 200)
        data_a = login_a.get_json()
        self.assertEqual(len(data_a["farms"]), 1)
        self.assertEqual(data_a["farms"][0]["farmerName"], "Kavita Reddy")
        self.assertEqual(data_a["farms"][0]["farmName"], "Reddy Paddy Estate")

        # GET /api/farm as Farmer A
        farms_a_res = self.client.get("/api/farm")
        self.assertEqual(farms_a_res.status_code, 200)
        self.assertEqual(len(farms_a_res.get_json()["farms"]), 1)
        self.assertNotEqual(farms_a_res.get_json()["farms"][0]["id"], farm_b_id)

    def test_04_existing_demo_farms_and_relationships_remain_intact(self):
        """4. Existing demo farms and relationships remain intact."""
        conn = get_db_connection()
        c = conn.cursor()

        # Check 3 demo users
        c.execute("SELECT id, email, farmer_name FROM users WHERE id IN ('user-1', 'user-2', 'user-3') ORDER BY id")
        demo_users = c.fetchall()
        self.assertEqual(len(demo_users), 3)
        self.assertEqual(demo_users[0]["farmer_name"], "Ramesh Kumar")
        self.assertEqual(demo_users[1]["farmer_name"], "Priya Sharma")
        self.assertEqual(demo_users[2]["farmer_name"], "Venkatesh Rao")

        # Check 3 demo farms and relationships
        c.execute("SELECT id, user_id, farmer_name, farm_name, crop_type FROM farms WHERE id IN ('farm-1', 'farm-2', 'farm-3') ORDER BY id")
        demo_farms = c.fetchall()
        self.assertEqual(len(demo_farms), 3)
        self.assertEqual(demo_farms[0]["user_id"], "user-1")
        self.assertEqual(demo_farms[0]["farm_name"], "Green Acres Paddy Estate")
        self.assertEqual(demo_farms[1]["user_id"], "user-2")
        self.assertEqual(demo_farms[1]["farm_name"], "Surya Paddy Farm")
        self.assertEqual(demo_farms[2]["user_id"], "user-3")
        self.assertEqual(demo_farms[2]["farm_name"], "Godavari Delta Paddy Field #4")

        # Check demo history
        for f_id in ["farm-1", "farm-2", "farm-3"]:
            c.execute("SELECT COUNT(*) FROM farm_monitoring_history WHERE farm_id = ?", (f_id,))
            count = c.fetchone()[0]
            self.assertGreaterEqual(count, 3, f"Demo farm {f_id} must have at least 3 baseline history entries.")

        conn.close()

    def test_05_satellite_analysis_and_prediction_history_persisted(self):
        """5. Satellite analysis and prediction history are persisted correctly where implemented."""
        # Log in as Farmer A
        login_res = self.client.post("/api/auth/login", json={
            "email": "kavita.reddy@telanganafarm.org",
            "password": "Password123!"
        })
        farm_a_id = login_res.get_json()["farm"]["id"]

        # Check history count before analysis
        history_before = get_farm_history(farm_a_id)
        count_before = len(history_before)

        # Trigger live farm-analysis
        analysis_res = self.client.get(f"/farm-analysis?farmId={farm_a_id}&latitude=18.4386&longitude=79.1288&fieldSizeAcres=6.0")
        self.assertEqual(analysis_res.status_code, 200)
        data = analysis_res.get_json()

        self.assertIn("cropHealth", data)
        self.assertIn("weather", data)
        self.assertIn("aiPrediction", data)
        self.assertIn("farm", data)

        # Verify observation was persisted in farm_monitoring_history
        history_after = get_farm_history(farm_a_id)
        self.assertEqual(len(history_after), count_before + 1, "New satellite analysis observation must be appended to farm_monitoring_history.")

        latest_record = history_after[-1]
        self.assertIsNotNone(latest_record["ndvi"])
        self.assertIsNotNone(latest_record["ndwi"])
        self.assertIsNotNone(latest_record["evi"])
        self.assertIsNotNone(latest_record["health_status"])

        # Verify farm trendData in GET /api/farm/<id> includes the new historical point
        farm_res = self.client.get(f"/api/farm/{farm_a_id}")
        self.assertEqual(farm_res.status_code, 200)
        trend = farm_res.get_json()["trendData"]
        self.assertEqual(len(trend), count_before + 1)

    def test_06_backend_ownership_checks_reject_cross_farmer_access(self):
        """6. Backend ownership checks reject cross-farmer access."""
        # Find Farm B ID
        conn = get_db_connection()
        c = conn.cursor()
        c.execute("SELECT id FROM farms WHERE farmer_name = 'Harpreet Singh'")
        farm_b_id = c.fetchone()["id"]
        conn.close()

        # Farmer A is logged in
        login_res = self.client.post("/api/auth/login", json={
            "email": "kavita.reddy@telanganafarm.org",
            "password": "Password123!"
        })
        csrf_a = login_res.get_json()["csrfToken"]

        # A. Attempting to view Farmer B's farm -> 403 Forbidden
        res_view = self.client.get(f"/api/farm/{farm_b_id}")
        self.assertEqual(res_view.status_code, 403, "Viewing another farmer's farm must return 403 Forbidden.")
        self.assertIn("Access denied", res_view.get_json().get("error", ""))

        # B. Attempting to view Farmer B's history -> 403 Forbidden
        res_hist = self.client.get(f"/api/farm/{farm_b_id}/history")
        self.assertEqual(res_hist.status_code, 403, "Viewing another farmer's history must return 403 Forbidden.")
        self.assertIn("Access denied", res_hist.get_json().get("error", ""))

        # C. Attempting to update Farmer B's farm location -> 403 Forbidden
        res_loc = self.client.post("/api/farm-location", json={
            "latitude": 25.0,
            "longitude": 80.0,
            "locationName": "Unauthorized Location Edit",
            "farmId": farm_b_id
        }, headers={"X-CSRF-Token": csrf_a})
        self.assertEqual(res_loc.status_code, 403, "Updating another farmer's location must return 403 Forbidden.")
        self.assertIn("Access denied", res_loc.get_json().get("error", ""))

        # D. Attempting to run /farm-analysis targeting Farmer B's farm -> 403 Forbidden
        res_analysis = self.client.get(f"/farm-analysis?farmId={farm_b_id}&latitude=31.6340&longitude=74.8723")
        self.assertEqual(res_analysis.status_code, 403, "Analyzing another farmer's farm must return 403 Forbidden.")
        self.assertIn("Access denied", res_analysis.get_json().get("error", ""))


if __name__ == "__main__":
    unittest.main(verbosity=2)
