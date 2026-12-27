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
    get_latest_farm_history,
    get_farm_history_for_user,
    save_farm_metrics,
    deserialize_boundary_polygon
)
from recommendation import generate_recommendation, normalize_recommendations
from utils.auth import require_auth


farm_bp = Blueprint("farm", __name__)

# Documented spectral display thresholds aligned with the backend label definitions
# in generate_training_dataset.py (assign_stress_label) and satellite.py (NDVI < 0.40).
# Assumption: These are project-defined Sentinel-2 L2A display thresholds, not site-calibrated
# field ground-truth limits for a specific paddy cultivar or soil type.
INDEX_THRESHOLDS = {
    "NDVI": {
        "healthyMin": 0.58,
        "moderateMin": 0.40,
        "stressMin": 0.22,
        "healthyRangeLabel": ">= 0.58",
        "source": "assign_stress_label & satellite.py (< 0.40 affected cutoff)",
    },
    "NDWI": {
        "healthyMin": 0.12,
        "moderateMin": 0.00,
        "stressMin": -0.10,
        "healthyRangeLabel": ">= 0.12",
        "source": "assign_stress_label",
    },
    "EVI": {
        "healthyMin": 0.35,
        "moderateMin": 0.20,
        "healthyRangeLabel": ">= 0.35",
        "source": "assign_stress_label (healthy EVI >= 0.35)",
    },
}


def classify_index_statuses(ndvi, ndwi, evi):
    """Returns consistent NDVI, NDWI, and EVI display status strings."""
    if ndvi is None:
        ndvi_status = "Unavailable"
    elif ndvi >= INDEX_THRESHOLDS["NDVI"]["healthyMin"]:
        ndvi_status = "Healthy Canopy"
    elif ndvi >= INDEX_THRESHOLDS["NDVI"]["moderateMin"]:
        ndvi_status = "Moderate Canopy"
    else:
        ndvi_status = "Critical Vegetation Stress"

    if ndwi is None:
        ndwi_status = "Unavailable"
    elif ndwi >= INDEX_THRESHOLDS["NDWI"]["healthyMin"]:
        ndwi_status = "Adequate Hydration"
    elif ndwi >= INDEX_THRESHOLDS["NDWI"]["moderateMin"]:
        ndwi_status = "Moderate Moisture"
    else:
        ndwi_status = "Moisture Deficit"

    if evi is None:
        evi_status = "Unavailable"
    elif evi >= INDEX_THRESHOLDS["EVI"]["healthyMin"]:
        evi_status = "High Biomass Density"
    elif evi >= INDEX_THRESHOLDS["EVI"]["moderateMin"]:
        evi_status = "Moderate Biomass"
    else:
        evi_status = "Low Biomass Density"

    return {
        "ndviStatus": ndvi_status,
        "ndwiStatus": ndwi_status,
        "eviStatus": evi_status,
    }


def _build_trend_data(raw_history):
    """
    Formats persisted monitoring records for the temporal chart.
    Prefers acquisition_date when available, falls back to recorded_at, and appends
    observation time when multiple records fall on the same primary date.
    """
    if not raw_history:
        return []

    parsed_entries = []
    date_counts = {}
    for item in raw_history:
        acq_raw = item.get("acquisition_date")
        acq_norm = str(acq_raw).strip()[:10] if acq_raw else None
        rec_raw = item.get("recorded_at")
        rec_dt = None
        if rec_raw:
            try:
                rec_dt = datetime.fromisoformat(str(rec_raw).replace("Z", "+00:00"))
            except Exception:
                rec_dt = None

        primary_date = acq_norm or (rec_dt.strftime("%Y-%m-%d") if rec_dt else None)
        if primary_date:
            date_counts[primary_date] = date_counts.get(primary_date, 0) + 1

        parsed_entries.append((item, acq_norm, rec_dt, primary_date))

    trend_data = []
    for idx, (item, acq_norm, rec_dt, primary_date) in enumerate(parsed_entries):
        base_label = None
        if primary_date:
            try:
                base_label = datetime.strptime(primary_date, "%Y-%m-%d").strftime("%b %d")
            except ValueError:
                base_label = primary_date

        if base_label and date_counts.get(primary_date, 0) > 1 and rec_dt is not None:
            day_label = f"{base_label} {rec_dt.strftime('%H:%M:%S')}"
        elif base_label:
            day_label = base_label
        else:
            day_label = f"Obs {idx + 1}"

        trend_data.append({
            "day": day_label,
            "date": item.get("recorded_at"),
            "recordedAt": item.get("recorded_at"),
            "acquisitionDate": acq_norm,
            "source": item.get("source"),
            "ndvi": item["ndvi"],
            "ndwi": item["ndwi"],
            "evi": item["evi"],
            "baselineNDVI": INDEX_THRESHOLDS["NDVI"]["healthyMin"],
            "temperature": item.get("temperature"),
            "rainfall": item.get("rainfall"),
            "status": item.get("health_status"),
        })
    return trend_data


def format_farm_response(row):
    """
    Formats a database row into the farm response object using persisted monitoring
    data and avoiding fabricated fallback values when telemetry is unavailable.
    """
    farm_id = row["id"]
    latest_hist = get_latest_farm_history(farm_id)
    raw_history = get_farm_history(farm_id, limit=30)

    saved_sat_meta = deserialize_boundary_polygon(latest_hist.get("satellite_metadata")) if latest_hist else None
    saved_weather_meta = deserialize_boundary_polygon(latest_hist.get("weather_metadata")) if latest_hist else None
    saved_pred_meta = deserialize_boundary_polygon(latest_hist.get("prediction_metadata")) if latest_hist else None

    boundary_polygon = deserialize_boundary_polygon(
        row["boundary_polygon"] if "boundary_polygon" in row.keys() else None
    ) if hasattr(row, "keys") else None

    status = row["health_status"] or (latest_hist.get("health_status") if latest_hist else None) or "Unknown"
    ndvi = row["ndvi"] if row["ndvi"] is not None else (latest_hist.get("ndvi") if latest_hist else None)
    ndwi = row["ndwi"] if row["ndwi"] is not None else (latest_hist.get("ndwi") if latest_hist else None)
    evi = row["evi"] if row["evi"] is not None else (latest_hist.get("evi") if latest_hist else None)

    norm_status = str(status).strip().lower()
    is_severe = "severe" in norm_status
    is_moderate = (not is_severe) and ("moderate" in norm_status)
    is_stress = (not is_severe) and (not is_moderate) and ("stress" in norm_status)
    is_healthy = (not is_severe) and (not is_moderate) and (not is_stress) and ("healthy" in norm_status)

    if is_severe:
        ai_status = "Severe"
        stress_category = "Severe Stress"
        default_stress_type = "Severe Vegetation Stress"
        default_risk_level = "High Risk"
    elif is_stress:
        ai_status = "Stress"
        stress_category = "Stress"
        default_stress_type = "Active Crop Moisture & Canopy Stress"
        default_risk_level = "High Risk"
    elif is_moderate:
        ai_status = "Moderate"
        stress_category = "Moderate Stress"
        default_stress_type = "Moderate Vegetative Canopy & Water Stress"
        default_risk_level = "Medium Risk"
    elif is_healthy:
        ai_status = "Healthy"
        stress_category = "Healthy"
        default_stress_type = "Optimal Crop Growth & Canopy Density"
        default_risk_level = "Low Risk"
    else:
        ai_status = status
        stress_category = status
        default_stress_type = "Monitoring Pending"
        default_risk_level = "Unknown"

    if isinstance(saved_pred_meta, dict) and saved_pred_meta.get("status"):
        ai_status = saved_pred_meta.get("status")
        confidence = saved_pred_meta.get("confidence")
        affected_area = saved_pred_meta.get("affectedAreaPercentage")
        risk_level = saved_pred_meta.get("riskLevel") or default_risk_level
        stress_type = saved_pred_meta.get("stressType") or default_stress_type
        diagnostic_summary = saved_pred_meta.get("diagnosticSummary")
        features_used = saved_pred_meta.get("featuresUsed")
    else:
        confidence = latest_hist.get("confidence") if latest_hist else None
        affected_area = latest_hist.get("affected_area") if latest_hist else None
        risk_level = default_risk_level
        stress_type = default_stress_type
        diagnostic_summary = (
            f"XGBoost evaluated Sentinel-2 NDVI ({ndvi}), NDWI ({ndwi}), EVI ({evi}) "
            f"and weather parameters. {stress_type} diagnosed."
            if ndvi is not None and ndwi is not None and evi is not None
            else "Monitoring data pending live satellite and weather analysis."
        )
        features_used = (
            {
                "NDVI": ndvi,
                "NDWI": ndwi,
                "EVI": evi,
                "Temperature": latest_hist.get("temperature") if latest_hist else None,
                "Rainfall": latest_hist.get("rainfall") if latest_hist else None,
            }
            if ndvi is not None and ndwi is not None and evi is not None
            else None
        )

    # Restore persisted satellite metadata without forcing a live download
    if isinstance(saved_sat_meta, dict):
        cleaned_sat_meta = {
            k: v
            for k, v in saved_sat_meta.items()
            if k not in (
                "sowingDate",
                "isPrePlantingImagery",
                "isSuitableForCurrentCrop",
                "isHistoricalObservation",
                "imageryCycleStatus",
                "imageryCycleNote",
                "prePlantingAffectedAreaPercentage",
            )
        }
        satellite_data = {
            **cleaned_sat_meta,
            "acquisitionDate": cleaned_sat_meta.get("acquisitionDate") or (latest_hist.get("acquisition_date") if latest_hist else None),
            "sceneId": cleaned_sat_meta.get("sceneId") or (latest_hist.get("scene_id") if latest_hist else None),
            "cloudCover": cleaned_sat_meta.get("cloudCover") if cleaned_sat_meta.get("cloudCover") is not None else (latest_hist.get("cloud_cover") if latest_hist else None),
        }
    elif latest_hist:
        hist_source = latest_hist.get("source") or ""
        hist_quality = latest_hist.get("analysis_quality")
        is_fallback = ("fallback" in hist_source.lower()) or (hist_quality == "SATELLITE_UNAVAILABLE")
        is_initial_baseline = "initial" in hist_source.lower() or "baseline initialization" in hist_source.lower()
        satellite_data = {
            "satellite": "Sentinel-2",
            "collection": "sentinel-2-l2a",
            "sceneId": latest_hist.get("scene_id"),
            "acquisitionDate": latest_hist.get("acquisition_date"),
            "cloudCover": latest_hist.get("cloud_cover"),
            "latitude": row["latitude"],
            "longitude": row["longitude"],
            "dataSource": hist_source or "Persisted Monitoring Record",
            "affectedAreaPercentage": affected_area,
            "boundaryMode": "EXACT_FARM_POLYGON" if boundary_polygon else "APPROXIMATE_POINT_BUFFER",
            "isApproximateBoundary": not bool(boundary_polygon),
            "isFallback": is_fallback,
            "dataAvailable": (not is_fallback) and (not is_initial_baseline),
            "analysisQuality": "SATELLITE_UNAVAILABLE" if is_fallback else "LIVE_SENTINEL_2",
        }
    else:
        satellite_data = None

    sat_is_fallback = bool(satellite_data.get("isFallback")) if satellite_data else False
    sat_data_available = bool(satellite_data.get("dataAvailable")) if satellite_data else False
    sat_analysis_quality = "SATELLITE_UNAVAILABLE" if sat_is_fallback else ("LIVE_SENTINEL_2" if sat_data_available else None)
    if isinstance(satellite_data, dict):
        satellite_data["analysisQuality"] = sat_analysis_quality or satellite_data.get("analysisQuality")

    if diagnostic_summary and str(diagnostic_summary).startswith("Historical Stress Observation"):
        temp_val = features_used.get("Temperature") if isinstance(features_used, dict) else None
        rain_val = features_used.get("Rainfall") if isinstance(features_used, dict) else None
        if ndvi is not None and ndwi is not None and evi is not None and temp_val is not None and rain_val is not None:
            diagnostic_summary = (
                f"XGBoost evaluated Sentinel-2 NDVI ({ndvi}), NDWI ({ndwi}), EVI ({evi}), "
                f"Temperature ({temp_val}°C), and Rainfall ({rain_val}mm). {stress_type} diagnosed."
            )
        elif ndvi is not None and ndwi is not None and evi is not None:
            diagnostic_summary = (
                f"XGBoost evaluated Sentinel-2 NDVI ({ndvi}), NDWI ({ndwi}), EVI ({evi}) "
                f"and weather parameters. {stress_type} diagnosed."
            )

    # Restore persisted weather telemetry or return honest unavailable state
    if isinstance(saved_weather_meta, dict) and saved_weather_meta.get("temperature") is not None:
        weather_data = {
            **saved_weather_meta,
            "isAvailable": True,
        }
    elif latest_hist and (
        latest_hist.get("temperature") is not None
        or latest_hist.get("humidity") is not None
        or latest_hist.get("rainfall") is not None
    ):
        weather_data = {
            "temperature": latest_hist.get("temperature"),
            "temperatureUnit": "°C",
            "humidity": latest_hist.get("humidity"),
            "rainfall": latest_hist.get("rainfall"),
            "rainfallUnit": "mm",
            "windSpeed": None,
            "source": "Persisted Monitoring Telemetry",
            "forecast": [],
            "isAvailable": True,
        }
    else:
        weather_data = {
            "temperature": None,
            "temperatureUnit": "°C",
            "humidity": None,
            "rainfall": None,
            "rainfallUnit": "mm",
            "windSpeed": None,
            "source": "Unavailable",
            "forecast": [],
            "isAvailable": False,
        }

    persisted_recs = (
        saved_pred_meta.get("aiRecommendations")
        if isinstance(saved_pred_meta, dict)
        else None
    )
    persisted_rec_meta = (
        saved_pred_meta.get("recommendationMetadata")
        if isinstance(saved_pred_meta, dict) and isinstance(saved_pred_meta.get("recommendationMetadata"), dict)
        else None
    )
    has_legacy_preplanting_fallback = bool(
        isinstance(persisted_recs, list)
        and any(isinstance(r, dict) and r.get("category") == "Historical Baseline" for r in persisted_recs)
        and (persisted_rec_meta or {}).get("source") != "gemini"
    )
    if isinstance(persisted_recs, list) and len(persisted_recs) > 0 and not has_legacy_preplanting_fallback:
        recommendations = normalize_recommendations(
            persisted_recs,
            status=ai_status,
            id_prefix=f"rec-{farm_id}",
        )
    else:
        acq_for_rec = satellite_data.get("acquisitionDate") if isinstance(satellite_data, dict) else None
        raw_recs = generate_recommendation({
            "status": ai_status,
            "isFallback": sat_is_fallback,
            "analysisQuality": sat_analysis_quality,
            "acquisitionDate": acq_for_rec,
        })
        recommendations = normalize_recommendations(
            raw_recs,
            status=ai_status,
            id_prefix=f"rec-{farm_id}",
        )

    detected_date = None
    if latest_hist and latest_hist.get("recorded_at"):
        detected_date = str(latest_hist["recorded_at"])[:10]

    # Load dynamic historical monitoring records for this farm from SQLite
    trend_data = _build_trend_data(raw_history)
    index_statuses = classify_index_statuses(ndvi, ndwi, evi)

    return {
        "id": row["id"],
        "farmerName": row["farmer_name"],
        "email": row["email"],
        "phone": row["phone"],
        "farmName": row["farm_name"],
        "cropType": row["crop_type"],
        "cropStage": row["crop_stage"],
        "fieldSizeAcres": row["area"],
        "area": row["area"],
        "location": {
            "address": row["address"],
            "lat": row["latitude"],
            "lng": row["longitude"],
            "pincode": row["pincode"]
        },
        "boundaryPolygon": boundary_polygon,
        "cropHealth": {
            "status": status,
            "statusScore": row["status_score"],
            "ndvi": ndvi,
            "ndviStatus": index_statuses["ndviStatus"],
            "ndwi": ndwi,
            "ndwiStatus": index_statuses["ndwiStatus"],
            "evi": evi,
            "eviStatus": index_statuses["eviStatus"],
            "chlorophyllIndex": row["chlorophyll_index"],
            "affectedAreaPercentage": affected_area,
            "isFallback": sat_is_fallback,
            "dataAvailable": sat_data_available,
            "analysisQuality": sat_analysis_quality,
        },
        "satelliteData": satellite_data,
        "weather": weather_data,
        "aiPrediction": {
            "modelName": "XGBoost Crop Stress Classification",
            "status": ai_status,
            "stressCategory": stress_category,
            "stressType": stress_type,
            "confidence": confidence,
            "affectedAreaPercentage": affected_area,
            "riskLevel": risk_level,
            "detectedDate": detected_date,
            "analysisQuality": sat_analysis_quality,
            "featuresUsed": features_used,
            "diagnosticSummary": diagnostic_summary
        },
        "aiRecommendations": recommendations,
        "recommendationMetadata": persisted_rec_meta,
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
    boundary_polygon = data.get("boundaryPolygon") if "boundaryPolygon" in data else data.get("boundary_polygon")
    clear_boundary = (
        ("boundaryPolygon" in data and data.get("boundaryPolygon") is None)
        or ("boundary_polygon" in data and data.get("boundary_polygon") is None)
    )

    if lat is None or lon is None:
        return jsonify({"success": False, "error": "Latitude and longitude are required"}), 400

    try:
        lat = float(lat)
        lon = float(lon)
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Latitude and longitude must be numbers"}), 400

    if not (-90.0 <= lat <= 90.0) or not (-180.0 <= lon <= 180.0):
        return jsonify({"success": False, "error": "Coordinates out of bounds"}), 400

    if boundary_polygon is not None:
        from satellite import parse_boundary_geometry
        try:
            parse_boundary_geometry(boundary_polygon)
        except ValueError as ve:
            return jsonify({"success": False, "error": f"Invalid boundaryPolygon: {ve}"}), 400

    result = update_farm_location_for_user(
        current_user_id,
        lat,
        lon,
        loc_name,
        farm_id=farm_id,
        boundary_polygon=boundary_polygon,
        clear_boundary=clear_boundary
    )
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
        "boundaryPolygon": boundary_polygon,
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


