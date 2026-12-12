from flask import Blueprint, jsonify, request
from satellite import get_satellite_data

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

XGBOOST_FEATURE_IMPORTANCE = [
    {"feature": "NDVI (Canopy Density)", "importance": 38.5},
    {"feature": "NDWI (Moisture Index)", "importance": 26.2},
    {"feature": "EVI (Enhanced Vegetation)", "importance": 18.4},
    {"feature": "Temperature (°C)", "importance": 9.8},
    {"feature": "Rainfall (mm)", "importance": 4.6},
    {"feature": "Humidity (%)", "importance": 2.5}
]


@satellite_bp.route("/api/satellite", methods=["GET"])
def get_satellite():
    lat = request.args.get("latitude", default=18.4386, type=float)
    lon = request.args.get("longitude", default=79.1288, type=float)
    acreage = request.args.get("fieldSizeAcres", default=6.5, type=float) or 6.5

    try:
        sat_data = get_satellite_data(lat, lon, acreage=acreage)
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
                "healthyRange": "0.7 - 0.9",
                "current": ndvi,
                "description": "Measures crop canopy density, vegetation health and chlorophyll activity."
            },
            "NDWI": {
                "name": "Normalized Difference Water Index",
                "formula": "(NIR - SWIR) / (NIR + SWIR)",
                "healthyRange": "0.3 - 0.7",
                "current": ndwi,
                "description": "Measures crop water availability and moisture stress."
            },
            "EVI": {
                "name": "Enhanced Vegetation Index",
                "formula": "2.5 * ((NIR - Red) / (NIR + 6*Red - 7.5*Blue + 1))",
                "healthyRange": "0.2 - 0.75",
                "current": evi,
                "description": "Improves vegetation monitoring by reducing atmospheric effects."
            }
        },
        "bandSpecs": SENTINEL_BAND_SPECS,
        "featureImportance": XGBOOST_FEATURE_IMPORTANCE
    })
