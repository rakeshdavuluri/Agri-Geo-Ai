import os
from datetime import timedelta
from flask import Flask, jsonify, request, session
from flask_cors import CORS

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"), override=False)
except ImportError:
    pass

from models.farm_model import (
    init_db,
    get_farm_by_id,
    get_all_farms,
    get_session,
    get_farm_by_id_and_user,
    get_farms_by_user_id,
    save_farm_metrics,
    add_farm_history_record,
    update_farm_location,
    update_farm_location_for_user,
    deserialize_boundary_polygon
)
from routes.farm_routes import farm_bp, format_farm_response
from routes.weather_routes import weather_bp
from routes.satellite_routes import satellite_bp
from routes.predict_routes import predict_bp
from routes.auth_routes import auth_bp

from satellite import get_satellite_data
from weather import get_weather_data
from prediction import predict_stress
from recommendation import generate_smart_recommendations
from utils.model_metrics import get_model_metadata

app = Flask(__name__)

# Configure session cookies & security
app.config.update(
    SECRET_KEY=os.environ.get("FLASK_SECRET_KEY", "agrishield-paddy-ai-secret-key-2026-secure"),
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=False,  # Set to True when served over HTTPS
    PERMANENT_SESSION_LIFETIME=timedelta(days=7)
)

# Allow credentialed communication with React frontend
CORS(
    app,
    supports_credentials=True,
    origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    allow_headers=["Content-Type", "X-CSRF-Token", "X-XSRF-TOKEN", "X-CSRFToken", "Authorization"]
)

# Initialize SQLite database and seed initial demo farms/users if not existing
init_db()

# Register API Blueprints
app.register_blueprint(auth_bp)
app.register_blueprint(farm_bp)
app.register_blueprint(weather_bp)
app.register_blueprint(satellite_bp)
app.register_blueprint(predict_bp)


@app.route("/", methods=["GET"])
def index():
    return jsonify({
        "status": "online",
        "service": "AgriShield AI - Paddy Crop Health & Stress Monitoring Backend (Flask)",
        "version": "2.6",
        "endpoints": [
            "POST /api/auth/register",
            "POST /api/auth/login",
            "GET  /api/auth/me",
            "POST /api/auth/logout",
            "GET  /api/auth/csrf",
            "GET  /api/farm",
            "GET  /api/farm/<id>",
            "GET  /api/farm/<id>/history",
            "POST /api/farm",
            "POST /api/farm-location",
            "POST /farm-location",
            "GET  /api/weather",
            "GET  /api/satellite",
            "POST /api/predict",
            "GET  /api/predict",
            "GET  /api/geocode",
            "GET  /farm-analysis"
        ]
    })



@app.route("/farm-location", methods=["POST"])
def farm_location():
    """
    Saves and updates the farm latitude, longitude, and location name in SQLite.
    Validates latitude between -90 and 90, longitude between -180 and 180.
    """
    data = request.get_json(silent=True) or {}

    lat = data.get("latitude")
    lon = data.get("longitude")
    loc_name = data.get("locationName") or data.get("address") or "Selected Farm Location"
    farm_id = data.get("farmId") or data.get("id")
    boundary_polygon = data.get("boundaryPolygon") if "boundaryPolygon" in data else data.get("boundary_polygon")
    clear_boundary = (
        ("boundaryPolygon" in data and data.get("boundaryPolygon") is None)
        or ("boundary_polygon" in data and data.get("boundary_polygon") is None)
    )

    if lat is None or lon is None:
        return jsonify({
            "success": False,
            "error": "Latitude and longitude are required"
        }), 400

    try:
        lat = float(lat)
        lon = float(lon)
    except (ValueError, TypeError):
        return jsonify({
            "success": False,
            "error": "Latitude and longitude must be valid numerical values"
        }), 400

    if not (-90.0 <= lat <= 90.0):
        return jsonify({
            "success": False,
            "error": "Latitude must be between -90 and 90 degrees"
        }), 400

    if not (-180.0 <= lon <= 180.0):
        return jsonify({
            "success": False,
            "error": "Longitude must be between -180 and 180 degrees"
        }), 400

    if boundary_polygon is not None:
        from satellite import parse_boundary_geometry
        try:
            parse_boundary_geometry(boundary_polygon)
        except ValueError as ve:
            return jsonify({
                "success": False,
                "error": f"Invalid boundaryPolygon: {ve}"
            }), 400

    user_id = session.get("user_id")
    if user_id:
        res = update_farm_location_for_user(
            user_id,
            lat,
            lon,
            loc_name,
            farm_id=farm_id,
            boundary_polygon=boundary_polygon,
            clear_boundary=clear_boundary
        )
        if isinstance(res, dict) and not res.get("success"):
            return jsonify({
                "success": False,
                "error": res.get("error", "Failed to update location.")
            }), res.get("status_code", 400)
    else:
        update_farm_location(
            lat,
            lon,
            loc_name,
            farm_id=farm_id,
            boundary_polygon=boundary_polygon,
            clear_boundary=clear_boundary
        )

    return jsonify({
        "success": True,
        "latitude": lat,
        "longitude": lon,
        "locationName": loc_name,
        "boundaryPolygon": boundary_polygon,
        "message": "Farm location saved successfully"
    }), 200



@app.route("/farm-analysis", methods=["GET"])
def farm_analysis():
    """
    Combined endpoint used by the React Dashboard to retrieve multispectral satellite,
    weather telemetry, XGBoost predictions, and agronomic recommendations in one call.
    Uses live Sentinel-2 satellite data by default with fallback safety.
    Persists historical observations to SQLite when linked to an authenticated farm.
    """
    farm_id = request.args.get("farmId") or request.args.get("farm_id")

    # Resolve authenticated session
    user_id = session.get("user_id")
    if not user_id:
        sess_token = session.get("session_token")
        if sess_token:
            sess_rec = get_session(sess_token)
            if sess_rec:
                user_id = sess_rec.get("user_id")

    # If farm_id provided, enforce ownership checks
    target_farm = None
    if farm_id:
        existing_farm = get_farm_by_id(farm_id)
        if not existing_farm:
            return jsonify({"success": False, "error": f"Farm '{farm_id}' not found."}), 404
        if existing_farm.get("user_id"):
            if not user_id or existing_farm["user_id"] != user_id:
                return jsonify({"success": False, "error": "Access denied: you do not own this farm."}), 403
            target_farm = existing_farm
        else:
            target_farm = existing_farm
    elif user_id:
        user_farms = get_farms_by_user_id(user_id)
        if user_farms:
            target_farm = user_farms[0]
            farm_id = target_farm["id"]

    default_lat = target_farm.get("latitude") if target_farm else 18.4386
    default_lon = target_farm.get("longitude") if target_farm else 79.1288
    default_area = target_farm.get("area") if target_farm else 6.5

    lat = request.args.get("latitude", default=default_lat, type=float)
    lon = request.args.get("longitude", default=default_lon, type=float)
    acreage = request.args.get("fieldSizeAcres", default=default_area, type=float) or default_area
    boundary_param = request.args.get("boundaryPolygon") or request.args.get("boundary_polygon")
    stored_boundary = deserialize_boundary_polygon(target_farm.get("boundary_polygon")) if target_farm else None
    boundary_polygon = boundary_param if boundary_param else stored_boundary

    # Attempt real Sentinel-2 retrieval from Microsoft Planetary Computer
    try:
        satellite_data = get_satellite_data(
            lat,
            lon,
            acreage=acreage,
            boundary_polygon=boundary_polygon,
        )
        is_fallback = False
        analysis_quality = "LIVE_SENTINEL_2"
    except Exception as e:
        print(f"Notice: Live satellite retrieval fallback triggered: {e}")
        is_fallback = True
        analysis_quality = "SATELLITE_UNAVAILABLE"
        satellite_data = {
            "ndvi": 0.175,
            "ndwi": -0.022,
            "evi": 0.218,
            "boundaryMode": "EXACT_FARM_POLYGON" if boundary_polygon else "APPROXIMATE_POINT_BUFFER",
            "isApproximateBoundary": not bool(boundary_polygon),
            "source": "Sentinel-2 L2A Satellite Data (Baseline Fallback)",
            "isFallback": True,
            "dataAvailable": False,
            "analysisQuality": "SATELLITE_UNAVAILABLE",
            "satelliteData": {
                "satellite": "Sentinel-2",
                "collection": "sentinel-2-l2a",
                "sceneId": None,
                "acquisitionDate": None,
                "cloudCover": None,
                "latitude": lat,
                "longitude": lon,
                "dataSource": "Microsoft Planetary Computer (Unavailable)",
                "boundaryMode": "EXACT_FARM_POLYGON" if boundary_polygon else "APPROXIMATE_POINT_BUFFER",
                "isApproximateBoundary": not bool(boundary_polygon),
                "isFallback": True,
                "dataAvailable": False,
                "analysisQuality": "SATELLITE_UNAVAILABLE"
            }
        }

    try:
        weather_data = get_weather_data(lat, lon)
    except Exception as e:
        print(f"Notice: Open-Meteo weather API fallback: {e}")
        weather_data = {
            "temperature": 24.3,
            "temperatureUnit": "°C",
            "humidity": 86,
            "rainfall": 0.0,
            "rainfallUnit": "mm",
            "windSpeed": 4.9,
            "source": "Open-Meteo Weather API",
            "forecast": [
                {"day": "Today", "temp": 24.3, "humidity": 86, "rainProb": "10%"},
                {"day": "Tomorrow", "temp": 26.5, "humidity": 80, "rainProb": "20%"},
                {"day": "Wed", "temp": 28.0, "humidity": 75, "rainProb": "45%"},
                {"day": "Thu", "temp": 29.2, "humidity": 70, "rainProb": "15%"},
                {"day": "Fri", "temp": 27.8, "humidity": 78, "rainProb": "60%"}
            ]
        }

    # Retrieve location address name
    saved_location_name = target_farm.get("address") if target_farm else "Karimnagar District, Telangana"
    if not target_farm:
        farms = get_all_farms()
        if farms:
            matched_farm = next(
                (f for f in farms if abs(f.get("latitude", 0) - lat) < 0.01 and abs(f.get("longitude", 0) - lon) < 0.01),
                farms[0]
            )
            saved_location_name = matched_farm.get("address") or matched_farm.get("locationName") or saved_location_name

    sat_meta = satellite_data.get("satelliteData") or {}

    # Always run the actual XGBoost v2 prediction on Sentinel-2 indices and weather
    prediction = predict_stress(satellite_data, weather_data)

    recommendations, recommendation_meta = generate_smart_recommendations(
        prediction,
        farm=target_farm,
        satellite_data=satellite_data,
        weather_data=weather_data,
        farm_id=target_farm["id"] if target_farm else None,
    )

    # Persist live observation & latest metrics if target_farm is owned
    status_val = prediction.get("status", "Healthy")
    status_score = (
        92
        if "healthy" in status_val.lower()
        else 55
        if "moderate" in status_val.lower()
        else 35
    )
    if target_farm and user_id and target_farm.get("user_id") == user_id:
        save_farm_metrics(target_farm["id"], user_id, {
            "ndvi": satellite_data["ndvi"],
            "ndwi": satellite_data["ndwi"],
            "evi": satellite_data["evi"],
            "health_status": status_val,
            "status_score": status_score,
            "chlorophyll_index": 40.0
        })
        persisted_prediction_meta = {
            **prediction,
            "aiRecommendations": recommendations,
            "recommendationMetadata": recommendation_meta,
        }
        add_farm_history_record(
            farm_id=target_farm["id"],
            ndvi=satellite_data["ndvi"],
            ndwi=satellite_data["ndwi"],
            evi=satellite_data["evi"],
            temperature=weather_data.get("temperature"),
            humidity=weather_data.get("humidity"),
            rainfall=weather_data.get("rainfall"),
            health_status=status_val,
            confidence=prediction.get("confidence"),
            affected_area=prediction.get("affectedAreaPercentage"),
            source=satellite_data.get("source", "Sentinel-2 Analysis"),
            acquisition_date=sat_meta.get("acquisitionDate"),
            scene_id=sat_meta.get("sceneId"),
            cloud_cover=sat_meta.get("cloudCover"),
            analysis_quality=analysis_quality,
            satellite_metadata=sat_meta,
            weather_metadata=weather_data,
            prediction_metadata=persisted_prediction_meta
        )

    updated_farm_data = None
    if target_farm:
        fresh_farm_row = get_farm_by_id(target_farm["id"])
        if fresh_farm_row:
            updated_farm_data = format_farm_response(fresh_farm_row)

    sat_meta_payload = satellite_data.get("satelliteData", {
        "satellite": "Sentinel-2",
        "collection": "sentinel-2-l2a",
        "acquisitionDate": None,
        "cloudCover": None,
        "latitude": lat,
        "longitude": lon,
        "dataSource": "Microsoft Planetary Computer",
        "affectedAreaPercentage": prediction.get("affectedAreaPercentage"),
        "affectedAreaMethod": prediction.get("affectedAreaMethod"),
        "affectedAreaThreshold": prediction.get("affectedAreaThreshold"),
        "isFallback": is_fallback,
        "dataAvailable": not is_fallback,
        "analysisQuality": analysis_quality
    })
    sat_meta_payload = {
        **sat_meta_payload,
        "analysisQuality": analysis_quality,
    }

    return jsonify({
        "location": {
            "latitude": lat,
            "longitude": lon,
            "locationName": saved_location_name
        },
        "cropHealth": {
            "ndvi": satellite_data["ndvi"],
            "ndwi": satellite_data["ndwi"],
            "evi": satellite_data["evi"],
            "status": prediction["status"],
            "affectedAreaPercentage": prediction.get("affectedAreaPercentage"),
            "affectedAreaMethod": prediction.get("affectedAreaMethod"),
            "affectedAreaThreshold": prediction.get("affectedAreaThreshold"),
            "boundaryMode": satellite_data.get("boundaryMode"),
            "isApproximateBoundary": satellite_data.get("isApproximateBoundary"),
            "boundaryLimitation": satellite_data.get("boundaryLimitation"),
            "validPixelCount": satellite_data.get("validPixelCount"),
            "totalBoundaryPixels": satellite_data.get("totalBoundaryPixels"),
            "isFallback": is_fallback,
            "dataAvailable": not is_fallback,
            "analysisQuality": analysis_quality
        },
        "weather": weather_data,
        "aiPrediction": prediction,
        "aiRecommendations": recommendations,
        "recommendationMetadata": recommendation_meta,
        "modelMetadata": get_model_metadata(),
        "satelliteData": sat_meta_payload,
        "affectedAreaPercentage": prediction.get("affectedAreaPercentage"),
        "affectedAreaMethod": prediction.get("affectedAreaMethod"),
        "affectedAreaThreshold": prediction.get("affectedAreaThreshold"),
        "isFallback": is_fallback,
        "dataAvailable": not is_fallback,
        "analysisQuality": analysis_quality,
        "farm": updated_farm_data
    })



if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"Starting AgriShield AI Flask Server on http://127.0.0.1:{port}")
    app.run(host="0.0.0.0", port=port, debug=True)
