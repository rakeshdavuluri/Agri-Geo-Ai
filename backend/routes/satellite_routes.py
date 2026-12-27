from flask import Blueprint, jsonify, request, session
from models.farm_model import get_farm_by_id, get_farms_by_user_id, get_session, deserialize_boundary_polygon
from routes.farm_routes import INDEX_THRESHOLDS
from satellite import get_satellite_data
from utils.model_metrics import get_model_metadata

satellite_bp = Blueprint("satellite", __name__)

SENTINEL_BAND_SPECS = [
    {
        "band": "B02 - Blue",
        "wavelength": "490 nm",
        "resolution": "10m",
        "role": "Atmospheric scattering, water body mapping & EVI soil adjustment"
    },
    {
        "band": "B03 - Green",
        "wavelength": "560 nm",
        "resolution": "10m",
        "role": "Vegetation peak reflectance & plant vigor assessment"
    },
    {
        "band": "B04 - Red",
        "wavelength": "665 nm",
        "resolution": "10m",
        "role": "Chlorophyll absorption reference band for NDVI calculation"
    },
    {
        "band": "B08 - NIR",
        "wavelength": "842 nm",
        "resolution": "10m",
        "role": "Near-Infrared canopy reflectance for biomass & cell structure"
    },
    {
        "band": "B11 - SWIR",
        "wavelength": "1610 nm",
        "resolution": "20m",
        "role": "Shortwave Infrared moisture absorption for NDWI calculation"
    }
]


@satellite_bp.route("/api/satellite", methods=["GET"])
def get_satellite():
    lat = request.args.get("latitude", default=18.4386, type=float)
    lon = request.args.get("longitude", default=79.1288, type=float)
    acreage = request.args.get("fieldSizeAcres", default=6.5, type=float) or 6.5
    farm_id = request.args.get("farmId") or request.args.get("farm_id")
    boundary_param = request.args.get("boundaryPolygon") or request.args.get("boundary_polygon")

    boundary_polygon = boundary_param
    if not boundary_polygon:
        user_id = session.get("user_id")
        if not user_id and session.get("session_token"):
            sess_rec = get_session(session.get("session_token"))
            if sess_rec:
                user_id = sess_rec.get("user_id")
        if farm_id:
            farm = get_farm_by_id(farm_id)
            if farm and (not farm.get("user_id") or farm.get("user_id") == user_id):
                boundary_polygon = deserialize_boundary_polygon(farm.get("boundary_polygon"))
        elif user_id:
            user_farms = get_farms_by_user_id(user_id)
            if user_farms:
                boundary_polygon = deserialize_boundary_polygon(user_farms[0].get("boundary_polygon"))

    try:
        sat_data = get_satellite_data(lat, lon, acreage=acreage, boundary_polygon=boundary_polygon)
        ndvi = sat_data.get("ndvi", 0.175)
        ndwi = sat_data.get("ndwi", -0.022)
        evi = sat_data.get("evi", 0.218)
        source = sat_data.get("source", "Sentinel-2 L2A Satellite Data")
        satellite_meta = sat_data.get("satelliteData", {})
        is_fallback = False
        analysis_quality = "LIVE_SENTINEL_2"
    except Exception as e:
        print(f"Planetary Computer fetch fallback: {e}")
        ndvi, ndwi, evi = 0.175, -0.022, 0.218
        source = "Sentinel-2 L2A Satellite Data (Cached Fallback)"
        is_fallback = True
        analysis_quality = "SATELLITE_UNAVAILABLE"
        satellite_meta = {
            "satellite": "Sentinel-2",
            "collection": "sentinel-2-l2a",
            "acquisitionDate": "2026-09-29",
            "cloudCover": 10.8,
            "latitude": lat,
            "longitude": lon,
            "dataSource": "Microsoft Planetary Computer (Fallback)",
            "isFallback": True,
            "dataAvailable": False,
            "analysisQuality": "SATELLITE_UNAVAILABLE"
        }

    return jsonify({
        "lastSync": satellite_meta.get("acquisitionDate", "2026-09-29"),
        "satellite": "Sentinel-2A / Sentinel-2B",
        "collection": "sentinel-2-l2a",
        "resolution": "10m Multispectral",
        "bandsUsed": ["B2 Blue", "B4 Red", "B8 Near Infrared", "B11 SWIR"],
        "satelliteData": satellite_meta,
        "isFallback": is_fallback,
        "dataAvailable": not is_fallback,
        "analysisQuality": analysis_quality,
        "currentIndices": {
            "ndvi": ndvi,
            "ndwi": ndwi,
            "evi": evi,
            "source": source,
            "isFallback": is_fallback,
            "dataAvailable": not is_fallback,
            "analysisQuality": analysis_quality
        },

        "indicesInfo": {
            "NDVI": {
                "name": "Normalized Difference Vegetation Index",
                "formula": "(NIR - Red) / (NIR + Red)",
                "healthyRange": INDEX_THRESHOLDS["NDVI"]["healthyRangeLabel"],
                "thresholds": INDEX_THRESHOLDS["NDVI"],
                "current": ndvi,
                "description": "Measures crop canopy density, vegetation health and chlorophyll activity."
            },
            "NDWI": {
                "name": "Normalized Difference Water Index",
                "formula": "(NIR - SWIR) / (NIR + SWIR)",
                "healthyRange": INDEX_THRESHOLDS["NDWI"]["healthyRangeLabel"],
                "thresholds": INDEX_THRESHOLDS["NDWI"],
                "current": ndwi,
                "description": "Measures crop water availability and moisture stress."
            },
            "EVI": {
                "name": "Enhanced Vegetation Index",
                "formula": "2.5 * ((NIR - Red) / (NIR + 6*Red - 7.5*Blue + 1))",
                "healthyRange": INDEX_THRESHOLDS["EVI"]["healthyRangeLabel"],
                "thresholds": INDEX_THRESHOLDS["EVI"],
                "current": evi,
                "description": "Improves vegetation monitoring by reducing atmospheric effects."
            }
        },
        "thresholds": INDEX_THRESHOLDS,
        "bandSpecs": SENTINEL_BAND_SPECS,
        "featureImportance": get_model_metadata()["featureImportance"],
        "modelMetadata": get_model_metadata()
    })
