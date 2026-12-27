import os
import joblib
import numpy as np

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model_v2.joblib")
ENCODER_PATH = os.path.join(BASE_DIR, "label_encoder_v2.joblib")

# Load trained model and encoder
model = joblib.load(MODEL_PATH)
encoder = joblib.load(ENCODER_PATH)


def predict_stress(satellite_data, weather_data):
    """
    Executes inference using the trained XGBoost model and returns the classified
    stress condition, class confidence percentage, and feature metadata.
    """
    ndvi = float(satellite_data["ndvi"])
    ndwi = float(satellite_data["ndwi"])
    evi = float(satellite_data["evi"])

    temperature = float(weather_data["temperature"])
    rainfall = float(weather_data["rainfall"])

    # Feature vector matching exact training order:
    # ['NDVI', 'NDWI', 'EVI', 'Temperature', 'Rainfall']
    features = np.array([[
        ndvi,
        ndwi,
        evi,
        temperature,
        rainfall
    ]])

    # Inference & Label Decoding
    prediction = model.predict(features)
    stress = encoder.inverse_transform(prediction)[0]

    # Model softmax probability distribution
    probability = model.predict_proba(features)
    confidence = round(float(max(probability[0])) * 100, 2)

    is_fallback = bool(satellite_data.get("isFallback", False) or not satellite_data.get("dataAvailable", True))
    analysis_quality = "SATELLITE_UNAVAILABLE" if is_fallback else "LIVE_SENTINEL_2"

    if is_fallback:
        status = "Healthy"
        risk = "Low Risk"
        affected = 0.0
        stress_type = "Baseline Field Monitoring (Pending Satellite Pass)"
        diagnostic_summary = (
            "Live Sentinel-2 satellite imagery currently pending/unavailable for this coordinate. "
            "Real-time weather telemetry active. Awaiting next Sentinel-2 orbital pass."
        )
    else:
        status = stress

        # Derive affectedAreaPercentage from actual Sentinel-2 spatial calculation
        raw_affected = satellite_data.get("affectedAreaPercentage")
        try:
            if raw_affected is not None:
                affected = round(float(raw_affected), 1)
                affected = max(0.0, min(100.0, affected))
            else:
                affected = 0.0
        except (ValueError, TypeError):
            affected = 0.0

        if stress == "Healthy":
            risk = "Low Risk"
            stress_type = "Optimal Crop Growth & Canopy Density"
        elif stress == "Moderate":
            risk = "Medium Risk"
            stress_type = "Moderate Vegetative Canopy & Water Stress"
        elif stress == "Stress":
            risk = "High Risk"
            stress_type = "Active Crop Moisture & Canopy Stress"
        else:  # Severe
            risk = "High Risk"
            stress_type = "Severe Vegetation Stress"

        diagnostic_summary = (
            f"XGBoost evaluated Sentinel-2 NDVI ({ndvi}), NDWI ({ndwi}), EVI ({evi}), "
            f"Temperature ({temperature}°C), and Rainfall ({rainfall}mm). {stress_type} diagnosed."
        )

    return {
        "modelName": "XGBoost Crop Stress Classification",
        "status": status,
        "stressType": stress_type,
        "confidence": confidence,
        "affectedAreaPercentage": affected,
        "affectedAreaMethod": satellite_data.get("affectedAreaMethod") if not is_fallback else None,
        "affectedAreaThreshold": satellite_data.get("affectedAreaThreshold") if not is_fallback else None,
        "riskLevel": risk,
        "isFallback": is_fallback,
        "dataAvailable": not is_fallback,
        "analysisQuality": analysis_quality,
        "diagnosticSummary": diagnostic_summary,
        "featuresUsed": {
            "NDVI": ndvi,
            "NDWI": ndwi,
            "EVI": evi,
            "Temperature": temperature,
            "Rainfall": rainfall
        }
    }