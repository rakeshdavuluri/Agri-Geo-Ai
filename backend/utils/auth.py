from functools import wraps
from flask import session, request, jsonify, g
from models.farm_model import get_user_by_id, get_session, delete_session



def require_auth(require_csrf=True):
    """
    Decorator for endpoints requiring an authenticated farmer session.
    Derives the farmer's identity strictly from the server-validated session.
    Validates CSRF tokens for state-changing HTTP methods (POST, PUT, PATCH, DELETE).
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            user_id = session.get("user_id")
            session_token = session.get("session_token")

            # Validate server-side session
            if not user_id or not session_token:
                return jsonify({
                    "success": False,
                    "error": "Authentication required. Please log in."
                }), 401

            server_session = get_session(session_token)
            if not server_session or server_session.get("user_id") != user_id:
                session.clear()
                return jsonify({
                    "success": False,
                    "error": "Your session has expired. Please log in again."
                }), 401

            # CSRF Verification for state-changing requests
            if require_csrf and request.method in ("POST", "PUT", "PATCH", "DELETE"):
                expected_csrf = session.get("csrf_token") or server_session.get("csrf_token")
                provided_csrf = (
                    request.headers.get("X-CSRF-Token") or
                    request.headers.get("X-XSRF-TOKEN") or
                    request.headers.get("X-CSRFToken") or
                    (request.get_json(silent=True) or {}).get("csrf_token")
                )

                if not expected_csrf or not provided_csrf or provided_csrf != expected_csrf:
                    return jsonify({
                        "success": False,
                        "error": "Security validation failed: Invalid or missing CSRF token."
                    }), 403

            # Fetch fresh user record
            user = get_user_by_id(user_id)
            if not user:
                session.clear()
                delete_session(session_token)
                return jsonify({
                    "success": False,
                    "error": "Farmer account not found. Please register or log in."
                }), 401

            g.current_user = user
            g.current_session = server_session

            return f(*args, **kwargs)
        return decorated_function
    return decorator
