def generate_recommendation(prediction):
    if prediction.get("isFallback") or prediction.get("analysisQuality") == "SATELLITE_UNAVAILABLE":
        return [
            {
                "title": "Awaiting Next Satellite Orbital Pass",
                "priority": "Low",
                "category": "Satellite Telemetry",
                "description": "Live Sentinel-2 multispectral tile is pending for this coordinate. Local weather telemetry and baseline monitoring remain active."
            },
            {
                "title": "Maintain Standard Field Management",
                "priority": "Low",
                "category": "Crop Health",
                "description": "Continue regular water scheduling and standard nutrient application according to current crop growth stage."
            }
        ]

    status = prediction.get("status", "Healthy")
    status_lower = str(status).lower()

    if "healthy" in status_lower:
        recommendations = [
            {
                "title": "Maintain Current Crop Management",
                "priority": "Medium",
                "description": "Crop health is good. Continue current irrigation and nutrient management practices."
            },
            {
                "title": "Continue Monitoring",
                "priority": "Low",
                "description": "Monitor NDVI changes through future satellite observations."
            }
        ]
    elif "moderate" in status_lower:
        recommendations = [
            {
                "title": "Check Water Availability",
                "priority": "High",
                "description": "Moderate crop stress detected. Verify irrigation and soil moisture conditions."
            },
            {
                "title": "Monitor Crop Growth Stage",
                "priority": "Medium",
                "description": "Observe crop development and adjust nutrient management if required."
            }
        ]
    elif "severe" in status_lower:
        recommendations = [
            {
                "title": "Immediate Field Inspection Required",
                "priority": "High",
                "description": "Severe crop stress detected. Inspect field conditions and take corrective action."
            },
            {
                "title": "Review Irrigation Conditions",
                "priority": "High",
                "description": "Check water supply and possible environmental stress factors."
            }
        ]
    else:  # "Stress" class
        recommendations = [
            {
                "title": "Field Stress Attention Required",
                "priority": "High",
                "description": "Active crop stress detected in field canopy. Inspect irrigation, drainage, and soil moisture levels."
            },
            {
                "title": "Targeted Moisture & Nutrient Check",
                "priority": "Medium",
                "description": "Review water availability and apply corrective nutrient management to mitigate canopy stress."
            }
        ]

    return recommendations