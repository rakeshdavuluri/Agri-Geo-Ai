from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from services.gemini_service import generate_paddy_recommendations


_VALID_PRIORITIES = {"high": "High", "medium": "Medium", "low": "Low"}


def generate_recommendation(prediction):
    if prediction.get("isFallback") or prediction.get("analysisQuality") == "SATELLITE_UNAVAILABLE":
        return [
            {
                "title": "Awaiting Next Satellite Orbital Pass",
                "priority": "Low",
                "category": "Satellite Telemetry",
                "description": "Live Sentinel-2 multispectral tile is pending for this coordinate. Local weather telemetry and baseline monitoring remain active.",
            },
            {
                "title": "Maintain Standard Field Management",
                "priority": "Low",
                "category": "Crop Health",
                "description": "Continue regular water scheduling and standard nutrient application according to current crop growth stage.",
            },
        ]

    status = prediction.get("status", "Healthy")
    status_lower = str(status).lower()

    if "healthy" in status_lower:
        recommendations = [
            {
                "title": "Maintain Current Crop Management",
                "priority": "Medium",
                "description": "Crop health is good. Continue current irrigation and nutrient management practices.",
            },
            {
                "title": "Continue Monitoring",
                "priority": "Low",
                "description": "Monitor NDVI changes through future satellite observations.",
            },
        ]
    elif "moderate" in status_lower:
        recommendations = [
            {
                "title": "Check Water Availability",
                "priority": "High",
                "description": "Moderate crop stress detected. Verify irrigation and soil moisture conditions.",
            },
            {
                "title": "Monitor Crop Growth Stage",
                "priority": "Medium",
                "description": "Observe crop development and adjust nutrient management if required.",
            },
        ]
    elif "severe" in status_lower:
        recommendations = [
            {
                "title": "Immediate Field Inspection Required",
                "priority": "High",
                "description": "Severe crop stress detected. Inspect field conditions and take corrective action.",
            },
            {
                "title": "Review Irrigation Conditions",
                "priority": "High",
                "description": "Check water supply and possible environmental stress factors.",
            },
        ]
    else:  # "Stress" class
        recommendations = [
            {
                "title": "Field Stress Attention Required",
                "priority": "High",
                "description": "Active crop stress detected in field canopy. Inspect irrigation, drainage, and soil moisture levels.",
            },
            {
                "title": "Targeted Moisture & Nutrient Check",
                "priority": "Medium",
                "description": "Review water availability and apply corrective nutrient management to mitigate canopy stress.",
            },
        ]

    return recommendations


def _default_timeframe_for_status(status: str, priority: str) -> str:
    norm_status = str(status or "").lower()
    if priority == "High" or "severe" in norm_status or (
        "stress" in norm_status and "moderate" not in norm_status
    ):
        return "Immediate"
    if "moderate" in norm_status or priority == "Medium":
        return "Within 48 hours"
    return "Ongoing"


def normalize_recommendations(
    items: list[dict[str, Any]] | None,
    *,
    status: str = "Healthy",
    id_prefix: str = "rec",
) -> list[dict[str, Any]]:
    """
    Normalizes raw rule-based or Gemini recommendation dicts into the canonical
    API schema: id, title, priority, category, description, timeframe.
    """
    normalized: list[dict[str, Any]] = []
    for item in items or []:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        description = str(item.get("description") or "").strip()
        if not title or not description:
            continue

        raw_priority = str(item.get("priority") or "Medium").strip().lower()
        priority = _VALID_PRIORITIES.get(raw_priority, "Medium")
        category = str(item.get("category") or "Crop Health").strip() or "Crop Health"
        timeframe = str(item.get("timeframe") or "").strip() or _default_timeframe_for_status(
            status, priority
        )

        idx = len(normalized) + 1
        rec_id = str(item.get("id") or f"{id_prefix}-{idx}").strip()
        normalized.append(
            {
                "id": rec_id,
                "title": title,
                "priority": priority,
                "category": category,
                "description": description,
                "timeframe": timeframe,
            }
        )
    return normalized


def build_recommendation_context(
    prediction: dict[str, Any],
    *,
    farm: dict[str, Any] | None = None,
    satellite_data: dict[str, Any] | None = None,
    weather_data: dict[str, Any] | None = None,
    cycle_info: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Assembles non-sensitive agronomic telemetry for Gemini without inventing
    missing values. Missing fields are explicitly represented as Unavailable.
    """
    sat_payload = satellite_data or {}
    sat_meta = (
        sat_payload.get("satelliteData")
        if isinstance(sat_payload.get("satelliteData"), dict)
        else {}
    )
    weather_payload = weather_data or {}
    farm_row = farm or {}
    cycle = cycle_info or {}

    raw_crop = farm_row.get("crop_type") or farm_row.get("cropType")
    crop_type = str(raw_crop).strip() if raw_crop else "Unavailable"
    crop_variety = "Unavailable"
    if crop_type != "Unavailable" and " - " in crop_type:
        crop_variety = crop_type.split(" - ", 1)[1].strip() or "Unavailable"

    crop_stage = (
        str(farm_row.get("crop_stage") or farm_row.get("cropStage")).strip()
        if (farm_row.get("crop_stage") or farm_row.get("cropStage"))
        else "Unavailable"
    )

    is_sat_unavailable = bool(
        prediction.get("isFallback")
        or prediction.get("analysisQuality") == "SATELLITE_UNAVAILABLE"
        or sat_payload.get("isFallback")
        or sat_meta.get("isFallback")
    )

    forecast_raw = weather_payload.get("forecast")
    forecast = forecast_raw[:5] if isinstance(forecast_raw, list) and forecast_raw else "Unavailable"

    return {
        "cropInformation": {
            "cropType": crop_type,
            "cropVariety": crop_variety,
            "cropStage": crop_stage,
        },
        "satelliteIndices": {
            "ndvi": sat_payload.get("ndvi") if not is_sat_unavailable else "Unavailable (Satellite Fallback)",
            "ndwi": sat_payload.get("ndwi") if not is_sat_unavailable else "Unavailable (Satellite Fallback)",
            "evi": sat_payload.get("evi") if not is_sat_unavailable else "Unavailable (Satellite Fallback)",
            "acquisitionDate": sat_meta.get("acquisitionDate") or "Unavailable",
            "analysisQuality": (
                "SATELLITE_UNAVAILABLE" if is_sat_unavailable else "LIVE_SENTINEL_2"
            ),
            "isFallback": is_sat_unavailable,
            "boundaryMode": sat_payload.get("boundaryMode") or sat_meta.get("boundaryMode") or "Unavailable",
            "affectedAreaPercentage": (
                prediction.get("affectedAreaPercentage") if not is_sat_unavailable else "Unavailable"
            ),
        },
        "weatherConditions": {
            "temperatureCelsius": weather_payload.get("temperature")
            if weather_payload.get("temperature") is not None
            else "Unavailable",
            "humidityPercent": weather_payload.get("humidity")
            if weather_payload.get("humidity") is not None
            else "Unavailable",
            "rainfallMm": weather_payload.get("rainfall")
            if weather_payload.get("rainfall") is not None
            else "Unavailable",
            "forecast": forecast,
        },
        "xgboostPrediction": {
            "predictedStatus": prediction.get("status") or "Unavailable",
            "confidencePercent": prediction.get("confidence")
            if prediction.get("confidence") is not None
            else "Unavailable",
            "riskLevel": prediction.get("riskLevel") or "Unavailable",
            "stressType": prediction.get("stressType") or "Unavailable",
        },
    }


def generate_smart_recommendations(
    prediction: dict[str, Any],
    *,
    farm: dict[str, Any] | None = None,
    satellite_data: dict[str, Any] | None = None,
    weather_data: dict[str, Any] | None = None,
    cycle_info: dict[str, Any] | None = None,
    farm_id: str | None = None,
    use_gemini: bool = True,
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    """
    Primary recommendation entry point for live farm analysis.
    Uses Gemini when telemetry is valid and configured, and cleanly falls back
    to deterministic rule-based recommendations on unavailable satellite data or
    any Gemini error. Never overrides XGBoost predictions and never returns empty.
    """
    status = str(prediction.get("status") or "Healthy")
    id_prefix = f"rec-{farm_id}" if farm_id else "rec-live"

    is_sat_unavailable = bool(
        prediction.get("isFallback")
        or prediction.get("analysisQuality") == "SATELLITE_UNAVAILABLE"
        or (satellite_data and satellite_data.get("isFallback"))
    )

    if is_sat_unavailable or not use_gemini:
        fallback_reason = "SATELLITE_UNAVAILABLE" if is_sat_unavailable else "GEMINI_DISABLED"
        sat_meta = (satellite_data or {}).get("satelliteData") or {}
        rule_input = {
            **prediction,
            "analysisQuality": "SATELLITE_UNAVAILABLE" if is_sat_unavailable else prediction.get("analysisQuality"),
            "acquisitionDate": sat_meta.get("acquisitionDate"),
        }
        fallback_recs = normalize_recommendations(
            generate_recommendation(rule_input),
            status=status,
            id_prefix=id_prefix,
        )
        return fallback_recs, {
            "source": "rule_based_fallback",
            "model": None,
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "fallbackReason": fallback_reason,
            "count": len(fallback_recs),
        }

    context = build_recommendation_context(
        prediction,
        farm=farm,
        satellite_data=satellite_data,
        weather_data=weather_data,
    )

    gemini_result = generate_paddy_recommendations(context)
    if gemini_result.get("success") and isinstance(gemini_result.get("data"), dict):
        raw_items = gemini_result["data"].get("recommendations")
        normalized = normalize_recommendations(
            raw_items if isinstance(raw_items, list) else None,
            status=status,
            id_prefix=id_prefix,
        )[:5]
        if len(normalized) >= 3:
            return normalized, {
                "source": "gemini",
                "model": gemini_result.get("model"),
                "generatedAt": datetime.now(timezone.utc).isoformat(),
                "fallbackReason": None,
                "count": len(normalized),
            }
        fallback_reason = "INSUFFICIENT_RECOMMENDATIONS"
    else:
        err = gemini_result.get("error") or {}
        fallback_reason = str(err.get("code") or "GEMINI_ERROR")

    sat_meta = (satellite_data or {}).get("satelliteData") or {}
    rule_input = {
        **prediction,
        "acquisitionDate": sat_meta.get("acquisitionDate"),
    }
    fallback_recs = normalize_recommendations(
        generate_recommendation(rule_input),
        status=status,
        id_prefix=id_prefix,
    )
    return fallback_recs, {
        "source": "rule_based_fallback",
        "model": gemini_result.get("model"),
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "fallbackReason": fallback_reason,
        "count": len(fallback_recs),
    }
