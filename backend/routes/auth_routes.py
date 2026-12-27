import re
from flask import Blueprint, request, jsonify, session, make_response, g
from werkzeug.security import check_password_hash

from models.farm_model import (
    get_user_by_email,
    get_user_by_id,
    create_user,
    create_session,
    delete_session,
    get_farms_by_user_id,
    add_farm_for_user,
    add_farm_history_record
)
from routes.farm_routes import format_farm_response
from utils.auth import require_auth

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.route("/register", methods=["POST"])
def register():
    """
    Registers a new farmer with unique email, hashed password, and initial farm plot.
    Establishes an authenticated HttpOnly session cookie.
    """
    data = request.get_json(silent=True) or {}

    farmer_name = (data.get("farmerName") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    phone = (data.get("phone") or "").strip()
    farm_name = (data.get("farmName") or "").strip()

    # Validation
    if not farmer_name:
        return jsonify({"success": False, "error": "Farmer full name is required."}), 400

    if not email or not EMAIL_REGEX.match(email):
        return jsonify({"success": False, "error": "A valid email address is required."}), 400

    if not password or len(password) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters long."}), 400

    if not farm_name:
        return jsonify({"success": False, "error": "Farm or plot name is required."}), 400

    # Enforce unique email
    existing_user = get_user_by_email(email)
    if existing_user:
        return jsonify({
            "success": False,
            "error": "An account with this email address already exists. Please log in or use a different email."
        }), 409

    try:
        # Create user with hashed password
        user = create_user(
            email=email,
            password=password,
            farmer_name=farmer_name,
            phone=phone
        )
        if not user:
            return jsonify({
                "success": False,
                "error": "Failed to create farmer account. Please try again."
            }), 500

        # Create initial farm owned by this user
        farm_data = {
            "farmerName": farmer_name,
            "farmName": farm_name,
            "cropType": data.get("cropType") or "Paddy - Sona Masoori (BPT 5204)",
            "cropStage": data.get("cropStage") or "Vegetative Stage",
            "sowingDate": (data.get("sowingDate") or data.get("sowing_date") or "").strip() or None,
            "fieldSizeAcres": data.get("fieldSizeAcres") or 5.0,
            "area": data.get("fieldSizeAcres") or 5.0,
            "address": data.get("address") or "Karimnagar District, Telangana",
            "pincode": data.get("pincode") or "505001",
            "latitude": float(data.get("latitude") or 18.4386),
            "longitude": float(data.get("longitude") or 79.1288),
            "boundaryPolygon": data.get("boundaryPolygon") or data.get("boundary_polygon"),
            "email": email,
            "phone": phone
        }
        created_farm = add_farm_for_user(farm_data, user["id"])

        if created_farm:
            add_farm_history_record(
                farm_id=created_farm["id"],
                ndvi=float(created_farm.get("ndvi") or 0.75),
                ndwi=float(created_farm.get("ndwi") or 0.55),
                evi=float(created_farm.get("evi") or 0.65),
                temperature=25.0,
                humidity=75.0,
                rainfall=0.0,
                health_status=created_farm.get("health_status") or "Healthy",
                confidence=96.0,
                affected_area=0.0,
                source="Initial Registration Baseline"
            )

        # Create server session
        sess = create_session(user["id"])

        # Set Flask signed session cookie
        session["user_id"] = user["id"]
        session["session_token"] = sess["token"]
        session["csrf_token"] = sess["csrf_token"]
        session.permanent = True

        formatted_farm = format_farm_response(created_farm) if created_farm else farm_data

        user_safe = {
            "id": user["id"],
            "email": user["email"],
            "farmerName": user.get("farmer_name") or user.get("farmerName") or farmer_name,
            "phone": user.get("phone", "")
        }

        resp = make_response(jsonify({
            "success": True,
            "message": "Registration successful. Welcome to Agri Geo AI!",
            "user": user_safe,
            "farm": formatted_farm,
            "farms": [formatted_farm],
            "csrfToken": sess["csrf_token"]
        }), 201)

        # Set readable CSRF cookie for client request header attachment
        resp.set_cookie(
            "XSRF-TOKEN",
            sess["csrf_token"],
            samesite="Lax",
            secure=False,
            httponly=False,
            path="/"
        )
        return resp

    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Registration failed due to a server error: {str(e)}"
        }), 500


@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Authenticates a farmer using email and hashed password.
    Establishes an authenticated HttpOnly session cookie.
    """
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({
            "success": False,
            "error": "Email address and password are required."
        }), 400

    user = get_user_by_email(email)
    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({
            "success": False,
            "error": "Invalid email address or password. Please verify your credentials."
        }), 401

    try:
        # Create server session
        sess = create_session(user["id"])

        # Set Flask signed session cookie
        session["user_id"] = user["id"]
        session["session_token"] = sess["token"]
        session["csrf_token"] = sess["csrf_token"]
        session.permanent = True

        # Fetch farms owned by this farmer
        user_farms = get_farms_by_user_id(user["id"])
        formatted_farms = [format_farm_response(f) for f in user_farms]
        active_farm = formatted_farms[0] if formatted_farms else None

        user_safe = {
            "id": user["id"],
            "email": user["email"],
            "farmerName": user["farmer_name"],
            "phone": user.get("phone", "")
        }

        resp = make_response(jsonify({
            "success": True,
            "message": "Login successful.",
            "user": user_safe,
            "farm": active_farm,
            "farms": formatted_farms,
            "csrfToken": sess["csrf_token"]
        }), 200)

        resp.set_cookie(
            "XSRF-TOKEN",
            sess["csrf_token"],
            samesite="Lax",
            secure=False,
            httponly=False,
            path="/"
        )
        return resp

    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Login failed due to a server error: {str(e)}"
        }), 500


@auth_bp.route("/me", methods=["GET"])
@require_auth(require_csrf=False)
def get_current_user():
    """
    Restores the authenticated session, returning the farmer profile and owned farms.
    """
    user = g.current_user
    user_farms = get_farms_by_user_id(user["id"])
    formatted_farms = [format_farm_response(f) for f in user_farms]

    user_safe = {
        "id": user["id"],
        "email": user["email"],
        "farmerName": user["farmer_name"],
        "phone": user.get("phone", "")
    }

    csrf_token = session.get("csrf_token") or g.current_session.get("csrf_token")

    resp = make_response(jsonify({
        "success": True,
        "authenticated": True,
        "user": user_safe,
        "farm": formatted_farms[0] if formatted_farms else None,
        "farms": formatted_farms,
        "csrfToken": csrf_token
    }), 200)

    if csrf_token:
        resp.set_cookie(
            "XSRF-TOKEN",
            csrf_token,
            samesite="Lax",
            secure=False,
            httponly=False,
            path="/"
        )

    return resp


@auth_bp.route("/logout", methods=["POST"])
def logout():
    """
    Terminates the farmer's session on the server and clears session cookies.
    """
    token = session.get("session_token")
    if token:
        delete_session(token)

    session.clear()

    resp = make_response(jsonify({
        "success": True,
        "message": "Logged out successfully."
    }), 200)

    resp.delete_cookie("XSRF-TOKEN", path="/")
    return resp


@auth_bp.route("/csrf", methods=["GET"])
def get_csrf():
    """
    Returns the CSRF token for the active session.
    """
    csrf_token = session.get("csrf_token")
    if not csrf_token:
        import secrets
        csrf_token = secrets.token_hex(24)
        session["csrf_token"] = csrf_token

    resp = make_response(jsonify({
        "success": True,
        "csrfToken": csrf_token
    }), 200)

    resp.set_cookie(
        "XSRF-TOKEN",
        csrf_token,
        samesite="Lax",
        secure=False,
        httponly=False,
        path="/"
    )
    return resp
