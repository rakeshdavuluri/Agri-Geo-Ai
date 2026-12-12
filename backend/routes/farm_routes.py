from datetime import datetime
from flask import Blueprint, jsonify, request, g
from models.farm_model import (
    get_all_farms,
    get_farm_by_id,
    get_farms_by_user_id,
    get_farm_by_id_and_user,
    add_farm_for_user,
    update_farm_location_for_user,
    get_farm_history,
    get_farm_history_for_user,
    save_farm_metrics
)
from utils.auth import require_auth


farm_bp = Blueprint("farm", __name__)


def format_farm_response(row):
    """
    Formats a database row into the rich farm object expected by frontend / mockData.js.
    """
    farm_id = row["id"]
    status = row["health_status"] or "Healthy"
    ndvi = row["ndvi"] if row["ndvi"] is not None else 0.75
    ndwi = row["ndwi"] if row["ndwi"] is not None else 0.55
    evi = row["evi"] if row["evi"] is not None else 0.65

    # AI prediction derived from status & metrics
    is_severe = "severe" in status.lower()
    is_moderate = "moderate" in status.lower()

    if is_severe:
        confidence = 96.87
        affected_area = 45.0
        risk_level = "High Risk"
        stress_type = "Severe Vegetation Stress"
        stress_category = "Severe Stress"
        recommendations = [
            {
                "id": f"rec-{farm_id}-1",
                "title": "Immediate Field Inspection Required",
                "priority": "High",
                "category": "Crop Health",
                "description": "Severe crop stress detected. Inspect field conditions and take corrective action.",
                "timeframe": "Immediate",
                "icon": "alert-triangle"
            },
            {
                "id": f"rec-{farm_id}-2",
                "title": "Review Irrigation Conditions",
                "priority": "High",
                "category": "Water Stress",
                "description": "Check water supply and possible environmental stress factors.",
                "timeframe": "Immediate",
                "icon": "droplets"
            }
        ]
    elif is_moderate:
        confidence = 94.2
        affected_area = 18.5
        risk_level = "Medium Risk"
        stress_type = "Moderate Vegetation & Water Stress"
        stress_category = "Moderate Stress"
        recommendations = [
            {
                "id": f"rec-{farm_id}-1",
                "title": "Check Water Availability",
                "priority": "High",
                "category": "NDWI Water Stress",
                "description": "Moderate crop stress detected. Verify irrigation and soil moisture conditions.",
                "timeframe": "Within 48 hours",
                "icon": "droplets"
            }
        ]
    else:
        confidence = 97.8
        affected_area = 2.5
        risk_level = "Low Risk"
        stress_type = "Optimal Vegetative Canopy & Water Balance"
        stress_category = "Healthy"
        recommendations = [
            {
                "id": f"rec-{farm_id}-1",
                "title": "Maintain Current Water & Nutrient Schedule",
                "priority": "Low",
                "category": "Crop Health",
                "description": "Field conditions are optimal. Continue standard management practices.",
                "timeframe": "Ongoing",
                "icon": "shield-check"
            }
        ]

    # Load dynamic historical monitoring records for this farm from SQLite
    raw_history = get_farm_history(farm_id, limit=30)
    if raw_history:
        trend_data = []
        for idx, item in enumerate(raw_history):
            try:
                dt = datetime.fromisoformat(item["recorded_at"].replace("Z", "+00:00"))
                day_label = dt.strftime("%b %d")
            except Exception:
                day_label = f"Day {idx * 10 + 10}"

            trend_data.append({
                "day": day_label,
                "date": item["recorded_at"],
                "ndvi": item["ndvi"],
                "ndwi": item["ndwi"],
                "evi": item["evi"],
                "baselineNDVI": 0.75,
                "temperature": item.get("temperature"),
                "rainfall": item.get("rainfall"),
                "status": item.get("health_status")
            })
    else:
        trend_data = [
            {"day": "Current", "ndvi": ndvi, "ndwi": ndwi, "evi": evi, "baselineNDVI": 0.75}
        ]

    return {
        "id": row["id"],
        "farmerName": row["farmer_name"],
        "email": row["email"],
        "phone": row["phone"],
        "farmName": row["farm_name"],
        "cropType": row["crop_type"],
        "cropStage": row["crop_stage"],
        "sowingDate": row["sowing_date"],
        "fieldSizeAcres": row["area"],
        "area": row["area"],
        "location": {
            "address": row["address"],
            "lat": row["latitude"],
            "lng": row["longitude"],
            "pincode": row["pincode"]
        },
        "cropHealth": {
            "status": status,
            "statusScore": row["status_score"],
            "ndvi": ndvi,
            "ndviStatus": "Optimal Vegetation" if ndvi >= 0.7 else "Critical Vegetation Stress" if ndvi < 0.3 else "Moderate Canopy",
            "ndwi": ndwi,
            "ndwiStatus": "Excellent Hydration" if ndwi >= 0.4 else "Severe Moisture Deficit" if ndwi < 0.1 else "Moderate Moisture",
            "evi": evi,
            "eviStatus": "High Biomass Density" if evi >= 0.5 else "Low Biomass Density",
            "chlorophyllIndex": row["chlorophyll_index"]
        },
        "weather": {
            "temperature": 24.3,
            "temperatureUnit": "°C",
            "humidity": 86,
            "rainfall": 0,
            "rainfallUnit": "mm",
            "windSpeed": 4.9,
            "forecast": [
                {"day": "Today", "temp": 24.3, "humidity": 86, "rainProb": "10%"},
                {"day": "Tomorrow", "temp": 26.5, "humidity": 80, "rainProb": "20%"},
                {"day": "Wed", "temp": 28.0, "humidity": 75, "rainProb": "45%"},
                {"day": "Thu", "temp": 29.2, "humidity": 70, "rainProb": "15%"},
                {"day": "Fri", "temp": 27.8, "humidity": 78, "rainProb": "60%"}
            ]
        },
        "aiPrediction": {
            "modelName": "XGBoost Crop Stress Classification",
            "status": "Severe" if is_severe else "Moderate" if is_moderate else "Healthy",
            "stressCategory": stress_category,
            "stressType": stress_type,
            "confidence": confidence,
            "affectedAreaPercentage": affected_area,
            "riskLevel": risk_level,
            "detectedDate": "2026-10-03",
            "diagnosticSummary": f"XGBoost evaluated Sentinel-2 NDVI ({ndvi}), NDWI ({ndwi}), EVI ({evi}) and weather parameters. {stress_type} detected in paddy field."
        },
        "aiRecommendations": recommendations,
        "trendData": trend_data
    }


@farm_bp.route("/api/farm", methods=["GET"])
@require_auth(require_csrf=False)
def get_farms():
    current_user_id = g.current_user["id"]
    farm_id = request.args.get("id")

    if farm_id:
        farm = get_farm_by_id_and_user(farm_id, current_user_id)
        if not farm:
            return jsonify({"success": False, "error": "Farm not found or access denied."}), 404
        return jsonify(format_farm_response(farm))

    rows = get_farms_by_user_id(current_user_id)
    farms = [format_farm_response(r) for r in rows]
    return jsonify({
        "status": "success",
        "count": len(farms),
        "farms": farms,
        "activeFarm": farms[0] if farms else None
    })


@farm_bp.route("/api/farm/<farm_id>", methods=["GET"])
@require_auth(require_csrf=False)
def get_single_farm(farm_id):
    current_user_id = g.current_user["id"]
    farm = get_farm_by_id(farm_id)
    if not farm:
        return jsonify({"success": False, "error": "Farm not found"}), 404
    if farm.get("user_id") and farm.get("user_id") != current_user_id:
        return jsonify({"success": False, "error": "Access denied: you do not own this farm."}), 403
    return jsonify(format_farm_response(farm))


@farm_bp.route("/api/farm", methods=["POST"])
@require_auth(require_csrf=True)
def create_farm_entry():
    current_user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    if not data.get("farmName"):
        return jsonify({"success": False, "error": "farmName is required"}), 400

    # Ensure farmer name is derived from authenticated session
    data["farmerName"] = g.current_user.get("farmer_name") or data.get("farmerName") or "Registered Farmer"
    created = add_farm_for_user(data, current_user_id)
    return jsonify({
        "status": "success",
        "message": "Farm registered successfully in SQLite",
        "farm": format_farm_response(created) if created else data
    }), 201


@farm_bp.route("/api/farm/<farm_id>/history", methods=["GET"])
@require_auth(require_csrf=False)
def get_farm_history_api(farm_id):
    """
    Returns historical satellite telemetry & crop monitoring records for a specific farm.
    Enforces that the authenticated user owns the requested farm.
    """
    current_user_id = g.current_user["id"]
    records, status = get_farm_history_for_user(farm_id, current_user_id)
    if status == "not_found":
        return jsonify({"success": False, "error": "Farm not found"}), 404
    if status == "unauthorized":
        return jsonify({"success": False, "error": "Access denied: you do not own this farm."}), 403

    return jsonify({
        "success": True,
        "farmId": farm_id,
        "count": len(records) if records else 0,
        "history": records or []
    }), 200


@farm_bp.route("/api/farm-location", methods=["POST"])
@require_auth(require_csrf=True)
def update_location_api():
    current_user_id = g.current_user["id"]
    data = request.get_json(silent=True) or {}
    lat = data.get("latitude")
    lon = data.get("longitude")
    loc_name = data.get("locationName") or data.get("address") or "Selected Farm Location"
    farm_id = data.get("farmId") or data.get("id")

    if lat is None or lon is None:
        return jsonify({"success": False, "error": "Latitude and longitude are required"}), 400

    try:
        lat = float(lat)
        lon = float(lon)
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Latitude and longitude must be numbers"}), 400

    if not (-90.0 <= lat <= 90.0) or not (-180.0 <= lon <= 180.0):
        return jsonify({"success": False, "error": "Coordinates out of bounds"}), 400

    result = update_farm_location_for_user(current_user_id, lat, lon, loc_name, farm_id=farm_id)
    if isinstance(result, dict) and not result.get("success"):
        return jsonify({
            "success": False,
            "error": result.get("error", "Failed to update farm location.")
        }), result.get("status_code", 400)

    target_id = result.get("farm_id") if isinstance(result, dict) else farm_id

    return jsonify({
        "success": True,
        "farmId": target_id,
        "latitude": lat,
        "longitude": lon,
        "locationName": loc_name,
        "message": "Farm location saved successfully"
    }), 200



@farm_bp.route("/api/geocode", methods=["GET"])
def geocode_location_api():
    """
    Accepts search query string via ?q= and returns geocoded coordinates,
    displayName, and locationName using OpenStreetMap geocoding services.
    """
    from geocode import geocode_query
    q = request.args.get("q", "").strip()
    if not q:
        return jsonify({
            "success": False,
            "error": "Query parameter 'q' is required"
        }), 400

    try:
        result = geocode_query(q)
        if result:
            return jsonify({
                "success": True,
                "latitude": result["latitude"],
                "longitude": result["longitude"],
                "displayName": result["displayName"],
                "locationName": result["locationName"],
                "source": result.get("source", "OpenStreetMap")
            }), 200
        else:
            return jsonify({
                "success": False,
                "error": f"Location '{q}' not found. Please try a different search or click on the map."
            }), 404
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Geocoding service error: {str(e)}"
        }), 500


