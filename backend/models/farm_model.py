import sqlite3
import os
import json
import secrets
from datetime import datetime, timedelta, timezone
from werkzeug.security import generate_password_hash, check_password_hash


def serialize_boundary_polygon(boundary_polygon):
    """Serializes a GeoJSON polygon/coordinates payload into a JSON string for SQLite storage."""
    if boundary_polygon is None or boundary_polygon == "":
        return None
    if isinstance(boundary_polygon, str):
        try:
            parsed = json.loads(boundary_polygon)
            return json.dumps(parsed) if parsed else None
        except Exception:
            return None
    if isinstance(boundary_polygon, (dict, list)):
        return json.dumps(boundary_polygon) if boundary_polygon else None
    return None


def deserialize_boundary_polygon(raw_value):
    """Parses a stored boundary_polygon JSON string into a Python dict/list or None."""
    if not raw_value:
        return None
    if isinstance(raw_value, (dict, list)):
        return raw_value
    if isinstance(raw_value, str):
        try:
            return json.loads(raw_value)
        except Exception:
            return None
    return None

def get_db_path():
    return os.environ.get("DATABASE_PATH") or os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "database.db"
    )

DB_PATH = get_db_path()


def get_db_connection():
    conn = sqlite3.connect(get_db_path())
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Users table with unique email and hashed password
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            farmer_name TEXT NOT NULL,
            phone TEXT,
            created_at TEXT NOT NULL
        )
    """)

    # 2. Server-side Sessions table for tracking valid sessions
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            csrf_token TEXT NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
    """)

    # 3. Farms table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS farms (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            farmer_name TEXT NOT NULL,
            farm_name TEXT NOT NULL,
            crop_type TEXT NOT NULL,
            crop_stage TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            area REAL NOT NULL,
            email TEXT,
            phone TEXT,
            address TEXT,
            pincode TEXT,
            sowing_date TEXT,
            ndvi REAL DEFAULT 0.175,
            ndwi REAL DEFAULT -0.022,
            evi REAL DEFAULT 0.218,
            health_status TEXT DEFAULT 'Severe Stress',
            status_score INTEGER DEFAULT 35,
            chlorophyll_index REAL DEFAULT 22.5,
            boundary_polygon TEXT
        )
    """)

    # 4. Backward-compatible Migration: Ensure user_id and boundary_polygon columns exist on farms
    cursor.execute("PRAGMA table_info(farms)")
    columns = [row["name"] for row in cursor.fetchall()]
    if "user_id" not in columns:
        cursor.execute("ALTER TABLE farms ADD COLUMN user_id TEXT")
    if "boundary_polygon" not in columns:
        cursor.execute("ALTER TABLE farms ADD COLUMN boundary_polygon TEXT")

    # 5. Farm Monitoring History table for persisting satellite analysis & crop-monitoring
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS farm_monitoring_history (
            id TEXT PRIMARY KEY,
            farm_id TEXT NOT NULL,
            recorded_at TEXT NOT NULL,
            ndvi REAL NOT NULL,
            ndwi REAL NOT NULL,
            evi REAL NOT NULL,
            temperature REAL,
            humidity REAL,
            rainfall REAL,
            health_status TEXT,
            confidence REAL,
            affected_area REAL,
            source TEXT,
            acquisition_date TEXT,
            scene_id TEXT,
            cloud_cover REAL,
            analysis_quality TEXT,
            satellite_metadata TEXT,
            weather_metadata TEXT,
            prediction_metadata TEXT,
            FOREIGN KEY (farm_id) REFERENCES farms (id) ON DELETE CASCADE
        )
    """)
    cursor.execute("PRAGMA table_info(farm_monitoring_history)")
    history_columns = [row["name"] for row in cursor.fetchall()]
    for col_name, col_type in (
        ("acquisition_date", "TEXT"),
        ("scene_id", "TEXT"),
        ("cloud_cover", "REAL"),
        ("analysis_quality", "TEXT"),
        ("satellite_metadata", "TEXT"),
        ("weather_metadata", "TEXT"),
        ("prediction_metadata", "TEXT"),
    ):
        if col_name not in history_columns:
            cursor.execute(f"ALTER TABLE farm_monitoring_history ADD COLUMN {col_name} {col_type}")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_history_farm_id ON farm_monitoring_history (farm_id, recorded_at ASC)")

    # 6. Seed initial demo farms if empty
    cursor.execute("SELECT COUNT(*) FROM farms")
    if cursor.fetchone()[0] == 0:
        demo_farms = [
            (
                "farm-1",
                "user-1",
                "Ramesh Kumar",
                "Green Acres Paddy Estate",
                "Paddy - Sona Masoori (BPT 5204)",
                "Vegetative Stage",
                18.4386,
                79.1288,
                6.5,
                "ramesh.kumar@agrifarm.in",
                "+91 98765 43210",
                "Karimnagar District, Telangana",
                "505001",
                "2026-08-10",
                0.175,
                -0.022,
                0.218,
                "Severe Stress",
                35,
                22.5
            ),
            (
                "farm-2",
                "user-2",
                "Priya Sharma",
                "Surya Paddy Farm",
                "Paddy - Basmati 1121",
                "Flowering Stage",
                29.6857,
                76.9905,
                8.2,
                "priya.sharma@krishiseva.org",
                "+91 91234 56789",
                "Karnal District, Haryana",
                "132001",
                "2026-07-20",
                0.81,
                0.58,
                0.69,
                "Healthy",
                92,
                46.8
            ),
            (
                "farm-3",
                "user-3",
                "Venkatesh Rao",
                "Godavari Delta Paddy Field #4",
                "Paddy - IR64",
                "Grain Filling Stage",
                16.9891,
                82.2475,
                4.8,
                "venkat.paddy@deltaagri.com",
                "+91 94400 11223",
                "East Godavari, Andhra Pradesh",
                "533001",
                "2026-07-01",
                0.49,
                0.31,
                0.39,
                "Severe Stress",
                42,
                26.4
            )
        ]

        cursor.executemany("""
            INSERT INTO farms (
                id, user_id, farmer_name, farm_name, crop_type, crop_stage,
                latitude, longitude, area, email, phone, address,
                pincode, sowing_date, ndvi, ndwi, evi, health_status,
                status_score, chlorophyll_index
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, demo_farms)
        conn.commit()

    # 7. Seed demo users matching existing farms if not present
    cursor.execute("SELECT COUNT(*) FROM users")
    if cursor.fetchone()[0] == 0:
        now_str = datetime.now(timezone.utc).isoformat()
        demo_password_hash = generate_password_hash("paddy123", method="pbkdf2:sha256")
        demo_users = [
            ("user-1", "ramesh.kumar@agrifarm.in", demo_password_hash, "Ramesh Kumar", "+91 98765 43210", now_str),
            ("user-2", "priya.sharma@krishiseva.org", demo_password_hash, "Priya Sharma", "+91 91234 56789", now_str),
            ("user-3", "venkat.paddy@deltaagri.com", demo_password_hash, "Venkatesh Rao", "+91 94400 11223", now_str),
        ]
        cursor.executemany("""
            INSERT OR IGNORE INTO users (id, email, password_hash, farmer_name, phone, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        """, demo_users)

        # Associate existing farms with demo users
        cursor.execute("UPDATE farms SET user_id = 'user-1' WHERE id = 'farm-1' AND (user_id IS NULL OR user_id = '')")
        cursor.execute("UPDATE farms SET user_id = 'user-2' WHERE id = 'farm-2' AND (user_id IS NULL OR user_id = '')")
        cursor.execute("UPDATE farms SET user_id = 'user-3' WHERE id = 'farm-3' AND (user_id IS NULL OR user_id = '')")
        conn.commit()

    # 8. Seed baseline historical monitoring data for demo farms if empty
    cursor.execute("SELECT COUNT(*) FROM farm_monitoring_history")
    if cursor.fetchone()[0] == 0:
        demo_history = [
            # farm-1
            ("hist-farm-1-1", "farm-1", "2026-09-10T10:00:00Z", 0.30, 0.60, 0.22, 26.5, 75.0, 0.0, "Moderate Stress", 94.2, 18.5, "Sentinel-2 Temporal Record"),
            ("hist-farm-1-2", "farm-1", "2026-09-20T10:00:00Z", 0.35, 0.40, 0.25, 27.0, 78.0, 1.2, "Moderate Stress", 94.5, 20.0, "Sentinel-2 Temporal Record"),
            ("hist-farm-1-3", "farm-1", "2026-10-15T10:00:00Z", 0.175, -0.022, 0.218, 24.3, 86.0, 0.0, "Severe Stress", 96.87, 45.0, "Sentinel-2 Temporal Record"),
            # farm-2
            ("hist-farm-2-1", "farm-2", "2026-09-10T10:00:00Z", 0.72, 0.50, 0.61, 28.0, 70.0, 0.0, "Healthy", 97.0, 3.0, "Sentinel-2 Temporal Record"),
            ("hist-farm-2-2", "farm-2", "2026-09-20T10:00:00Z", 0.76, 0.54, 0.65, 28.5, 68.0, 0.0, "Healthy", 97.5, 2.8, "Sentinel-2 Temporal Record"),
            ("hist-farm-2-3", "farm-2", "2026-10-15T10:00:00Z", 0.81, 0.58, 0.69, 29.0, 65.0, 0.0, "Healthy", 97.8, 2.5, "Sentinel-2 Temporal Record"),
            # farm-3
            ("hist-farm-3-1", "farm-3", "2026-09-10T10:00:00Z", 0.42, 0.28, 0.35, 27.5, 82.0, 2.0, "Moderate Stress", 93.0, 22.0, "Sentinel-2 Temporal Record"),
            ("hist-farm-3-2", "farm-3", "2026-09-20T10:00:00Z", 0.46, 0.30, 0.38, 28.0, 80.0, 0.5, "Moderate Stress", 94.0, 20.0, "Sentinel-2 Temporal Record"),
            ("hist-farm-3-3", "farm-3", "2026-10-15T10:00:00Z", 0.49, 0.31, 0.39, 26.8, 84.0, 1.0, "Severe Stress", 95.5, 42.0, "Sentinel-2 Temporal Record"),
        ]
        cursor.executemany("""
            INSERT OR IGNORE INTO farm_monitoring_history (
                id, farm_id, recorded_at, ndvi, ndwi, evi,
                temperature, humidity, rainfall, health_status,
                confidence, affected_area, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, demo_history)
        conn.commit()

    # 9. Ensure existing farms without history get a baseline record
    cursor.execute("""
        SELECT f.id, f.ndvi, f.ndwi, f.evi, f.health_status, f.status_score, f.sowing_date
        FROM farms f
        LEFT JOIN farm_monitoring_history h ON f.id = h.farm_id
        WHERE h.id IS NULL
    """)
    unrecorded = cursor.fetchall()
    now_str = datetime.now(timezone.utc).isoformat()
    for row in unrecorded:
        f_id = row["id"]
        h_id = f"hist-{f_id}-{secrets.token_hex(4)}"
        cursor.execute("""
            INSERT INTO farm_monitoring_history (
                id, farm_id, recorded_at, ndvi, ndwi, evi,
                temperature, humidity, rainfall, health_status,
                confidence, affected_area, source
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            h_id,
            f_id,
            now_str,
            float(row["ndvi"] or 0.75),
            float(row["ndwi"] or 0.55),
            float(row["evi"] or 0.65),
            25.0,
            75.0,
            0.0,
            row["health_status"] or "Healthy",
            96.0,
            0.0,
            "Baseline Initialization"
        ))
    if unrecorded:
        conn.commit()

    conn.commit()
    conn.close()


# ============================================================================
# USER & SESSION ACCESS HELPERS
# ============================================================================

def get_user_by_id(user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, email, farmer_name, phone, created_at FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def get_user_by_email(email):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email.strip(),))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def create_user(email: str, password: str, farmer_name: str, phone: str = "") -> dict:
    conn = get_db_connection()
    cursor = conn.cursor()
    user_id = f"user-{secrets.token_hex(8)}"
    password_hash = generate_password_hash(password, method="pbkdf2:sha256")
    now_str = datetime.now(timezone.utc).isoformat()

    clean_email = email.strip().lower()
    clean_name = farmer_name.strip()
    clean_phone = phone.strip() if phone else ""

    cursor.execute("""
        INSERT INTO users (id, email, password_hash, farmer_name, phone, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (user_id, clean_email, password_hash, clean_name, clean_phone, now_str))
    conn.commit()

    cursor.execute("SELECT id, email, farmer_name, phone, created_at FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise RuntimeError(f"Database insertion failed: User record '{user_id}' could not be read from database.")
    return dict(row)




def create_session(user_id, lifetime_days=7):
    conn = get_db_connection()
    cursor = conn.cursor()
    token = secrets.token_hex(32)
    csrf_token = secrets.token_hex(24)
    now = datetime.now(timezone.utc)
    expires = now + timedelta(days=lifetime_days)

    cursor.execute("""
        INSERT INTO sessions (token, user_id, csrf_token, created_at, expires_at)
        VALUES (?, ?, ?, ?, ?)
    """, (token, user_id, csrf_token, now.isoformat(), expires.isoformat()))
    conn.commit()
    conn.close()

    return {
        "token": token,
        "csrf_token": csrf_token,
        "expires_at": expires.isoformat()
    }


def get_session(token):
    if not token:
        return None
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM sessions WHERE token = ?", (token,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        return None

    sess = dict(row)
    try:
        expires = datetime.fromisoformat(sess["expires_at"])
        if datetime.now(timezone.utc) > expires:
            delete_session(token)
            return None
    except Exception:
        pass

    return sess


def delete_session(token):
    if not token:
        return
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM sessions WHERE token = ?", (token,))
    conn.commit()
    conn.close()


def delete_user_sessions(user_id):
    if not user_id:
        return
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM sessions WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()


# ============================================================================
# FARM DATA ACCESS HELPERS WITH OWNERSHIP ENFORCEMENT
# ============================================================================

def get_all_farms():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM farms")
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


def get_farms_by_user_id(user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM farms WHERE user_id = ? ORDER BY ROWID ASC", (user_id,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


def get_farm_by_id(farm_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM farms WHERE id = ?", (farm_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def get_farm_by_id_and_user(farm_id, user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM farms WHERE id = ? AND user_id = ?", (farm_id, user_id))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def add_farm_for_user(farm_data, user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    farm_id = farm_data.get("id") or f"farm-{secrets.token_hex(6)}"
    boundary_json = serialize_boundary_polygon(
        farm_data.get("boundaryPolygon") or farm_data.get("boundary_polygon")
    )

    cursor.execute("""
        INSERT INTO farms (
            id, user_id, farmer_name, farm_name, crop_type, crop_stage,
            latitude, longitude, area, email, phone, address,
            pincode, sowing_date, ndvi, ndwi, evi, health_status,
            status_score, chlorophyll_index, boundary_polygon
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        farm_id,
        user_id,
        farm_data.get("farmerName", "Farmer"),
        farm_data.get("farmName", "My Paddy Plot"),
        farm_data.get("cropType", "Paddy - Sona Masoori (BPT 5204)"),
        farm_data.get("cropStage", "Vegetative Stage"),
        float(farm_data.get("latitude", 18.4386)),
        float(farm_data.get("longitude", 79.1288)),
        float(farm_data.get("area", farm_data.get("fieldSizeAcres", 5.0))),
        farm_data.get("email", ""),
        farm_data.get("phone", ""),
        farm_data.get("address", "Paddy Farm Region"),
        farm_data.get("pincode", "500001"),
        farm_data.get("sowingDate") or farm_data.get("sowing_date") or datetime.now().strftime("%Y-%m-%d"),
        float(farm_data.get("ndvi", 0.75)),
        float(farm_data.get("ndwi", 0.55)),
        float(farm_data.get("evi", 0.65)),
        farm_data.get("healthStatus", "Healthy"),
        int(farm_data.get("statusScore", 85)),
        float(farm_data.get("chlorophyllIndex", 40.0)),
        boundary_json
    ))
    conn.commit()

    cursor.execute("SELECT * FROM farms WHERE id = ?", (farm_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise RuntimeError(f"Database insertion failed: Farm record '{farm_id}' could not be read from database.")
    return dict(row)


def update_farm_location_for_user(
    user_id,
    latitude,
    longitude,
    location_name,
    farm_id=None,
    boundary_polygon=None,
    clear_boundary=False
):
    """
    Updates the farm latitude, longitude, address, and optional boundary polygon
    strictly for the authenticated user's farm.
    Returns dict: {"success": bool, "status_code": int, "error": str|None, "farm_id": str}
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    boundary_json = serialize_boundary_polygon(boundary_polygon)

    if farm_id:
        cursor.execute("SELECT user_id FROM farms WHERE id = ?", (farm_id,))
        row = cursor.fetchone()
        if not row:
            conn.close()
            return {"success": False, "status_code": 404, "error": "Farm not found"}
        if row["user_id"] and row["user_id"] != user_id:
            conn.close()
            return {"success": False, "status_code": 403, "error": "Access denied: you do not own this farm."}

        if boundary_json is not None:
            cursor.execute("""
                UPDATE farms
                SET latitude = ?, longitude = ?, address = ?, boundary_polygon = ?
                WHERE id = ? AND user_id = ?
            """, (latitude, longitude, location_name, boundary_json, farm_id, user_id))
        elif clear_boundary:
            cursor.execute("""
                UPDATE farms
                SET latitude = ?, longitude = ?, address = ?, boundary_polygon = NULL
                WHERE id = ? AND user_id = ?
            """, (latitude, longitude, location_name, farm_id, user_id))
        else:
            cursor.execute("""
                UPDATE farms
                SET latitude = ?, longitude = ?, address = ?
                WHERE id = ? AND user_id = ?
            """, (latitude, longitude, location_name, farm_id, user_id))
        conn.commit()
        conn.close()
        return {"success": True, "status_code": 200, "farm_id": farm_id}
    else:
        cursor.execute("SELECT id FROM farms WHERE user_id = ? ORDER BY ROWID ASC LIMIT 1", (user_id,))
        row = cursor.fetchone()
        if row:
            target_id = row["id"]
            if boundary_json is not None:
                cursor.execute("""
                    UPDATE farms
                    SET latitude = ?, longitude = ?, address = ?, boundary_polygon = ?
                    WHERE id = ? AND user_id = ?
                """, (latitude, longitude, location_name, boundary_json, target_id, user_id))
            elif clear_boundary:
                cursor.execute("""
                    UPDATE farms
                    SET latitude = ?, longitude = ?, address = ?, boundary_polygon = NULL
                    WHERE id = ? AND user_id = ?
                """, (latitude, longitude, location_name, target_id, user_id))
            else:
                cursor.execute("""
                    UPDATE farms
                    SET latitude = ?, longitude = ?, address = ?
                    WHERE id = ? AND user_id = ?
                """, (latitude, longitude, location_name, target_id, user_id))
        else:
            target_id = f"farm-{secrets.token_hex(6)}"
            cursor.execute("""
                INSERT INTO farms (
                    id, user_id, farmer_name, farm_name, crop_type, crop_stage,
                    latitude, longitude, area, address, boundary_polygon
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                target_id,
                user_id,
                "Registered Farmer",
                "Primary Paddy Plot",
                "Paddy - Sona Masoori (BPT 5204)",
                "Vegetative Stage",
                latitude,
                longitude,
                5.0,
                location_name,
                boundary_json
            ))
        conn.commit()
        conn.close()
        return {"success": True, "status_code": 200, "farm_id": target_id}


# ============================================================================
# FARM MONITORING HISTORY & METRICS PERSISTENCE
# ============================================================================

def add_farm_history_record(
    farm_id: str,
    ndvi: float,
    ndwi: float,
    evi: float,
    temperature: float = 25.0,
    humidity: float = 75.0,
    rainfall: float = 0.0,
    health_status: str = "Healthy",
    confidence: float = 95.0,
    affected_area: float = 0.0,
    source: str = "Sentinel-2 Telemetry",
    recorded_at: str = None,
    acquisition_date: str = None,
    scene_id: str = None,
    cloud_cover: float = None,
    analysis_quality: str = None,
    satellite_metadata=None,
    weather_metadata=None,
    prediction_metadata=None
) -> dict:
    """
    Inserts a historical observation record for a farm into farm_monitoring_history.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    record_id = f"hist-{farm_id}-{secrets.token_hex(4)}"
    if not recorded_at:
        recorded_at = datetime.now(timezone.utc).isoformat()

    sat_json = serialize_boundary_polygon(satellite_metadata)
    weather_json = serialize_boundary_polygon(weather_metadata)
    pred_json = serialize_boundary_polygon(prediction_metadata)

    cursor.execute("""
        INSERT INTO farm_monitoring_history (
            id, farm_id, recorded_at, ndvi, ndwi, evi,
            temperature, humidity, rainfall, health_status,
            confidence, affected_area, source,
            acquisition_date, scene_id, cloud_cover, analysis_quality,
            satellite_metadata, weather_metadata, prediction_metadata
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        record_id, farm_id, recorded_at, float(ndvi), float(ndwi), float(evi),
        float(temperature) if temperature is not None else None,
        float(humidity) if humidity is not None else None,
        float(rainfall) if rainfall is not None else None,
        health_status,
        float(confidence) if confidence is not None else None,
        float(affected_area) if affected_area is not None else None,
        source,
        acquisition_date,
        scene_id,
        float(cloud_cover) if cloud_cover is not None else None,
        analysis_quality,
        sat_json,
        weather_json,
        pred_json
    ))
    conn.commit()
    cursor.execute("SELECT * FROM farm_monitoring_history WHERE id = ?", (record_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else {}


def get_latest_farm_history(farm_id: str) -> dict | None:
    """
    Fetches the single most recent monitoring observation for a farm.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM farm_monitoring_history
        WHERE farm_id = ?
        ORDER BY recorded_at DESC, ROWID DESC
        LIMIT 1
    """, (farm_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def get_farm_history(farm_id: str, limit: int = 30) -> list:
    """
    Fetches the monitoring history for a farm, ordered chronologically.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM farm_monitoring_history
        WHERE farm_id = ?
        ORDER BY recorded_at ASC
        LIMIT ?
    """, (farm_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_farm_history_for_user(farm_id: str, user_id: str, limit: int = 30):
    """
    Returns (records, "ok") if user owns the farm.
    Returns (None, "not_found") if farm does not exist.
    Returns (None, "unauthorized") if user does not own the farm.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT user_id FROM farms WHERE id = ?", (farm_id,))
    farm_row = cursor.fetchone()
    if not farm_row:
        conn.close()
        return None, "not_found"
    if farm_row["user_id"] and farm_row["user_id"] != user_id:
        conn.close()
        return None, "unauthorized"

    cursor.execute("""
        SELECT * FROM farm_monitoring_history
        WHERE farm_id = ?
        ORDER BY recorded_at ASC
        LIMIT ?
    """, (farm_id, limit))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows], "ok"


def save_farm_metrics(farm_id: str, user_id: str, metrics: dict) -> bool:
    """
    Updates the latest telemetry metrics on the farm record strictly if owned by user_id.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT user_id FROM farms WHERE id = ?", (farm_id,))
    row = cursor.fetchone()
    if not row or (row["user_id"] and row["user_id"] != user_id):
        conn.close()
        return False

    cursor.execute("""
        UPDATE farms
        SET ndvi = ?, ndwi = ?, evi = ?, health_status = ?, status_score = ?, chlorophyll_index = ?
        WHERE id = ? AND user_id = ?
    """, (
        float(metrics.get("ndvi", 0.75)),
        float(metrics.get("ndwi", 0.55)),
        float(metrics.get("evi", 0.65)),
        metrics.get("health_status", "Healthy"),
        int(metrics.get("status_score", 85)),
        float(metrics.get("chlorophyll_index", 40.0)),
        farm_id,
        user_id
    ))
    conn.commit()
    conn.close()
    return True


def add_farm(farm_data):
    """Legacy helper maintained for backward compatibility."""
    user_id = farm_data.get("userId") or farm_data.get("user_id")
    return add_farm_for_user(farm_data, user_id)


def update_farm_location(latitude, longitude, location_name, farm_id=None, boundary_polygon=None, clear_boundary=False):
    """Legacy helper maintained for backward compatibility."""
    conn = get_db_connection()
    cursor = conn.cursor()
    boundary_json = serialize_boundary_polygon(boundary_polygon)
    target_id = farm_id
    if not target_id:
        cursor.execute("SELECT id FROM farms ORDER BY ROWID ASC LIMIT 1")
        row = cursor.fetchone()
        target_id = row["id"] if row else None

    if target_id:
        if boundary_json is not None:
            cursor.execute("""
                UPDATE farms
                SET latitude = ?, longitude = ?, address = ?, boundary_polygon = ?
                WHERE id = ?
            """, (latitude, longitude, location_name, boundary_json, target_id))
        elif clear_boundary:
            cursor.execute("""
                UPDATE farms
                SET latitude = ?, longitude = ?, address = ?, boundary_polygon = NULL
                WHERE id = ?
            """, (latitude, longitude, location_name, target_id))
        else:
            cursor.execute("""
                UPDATE farms
                SET latitude = ?, longitude = ?, address = ?
                WHERE id = ?
            """, (latitude, longitude, location_name, target_id))
    conn.commit()
    conn.close()



