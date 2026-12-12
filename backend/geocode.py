import requests
import logging

logger = logging.getLogger(__name__)

OSM_USER_AGENT = "AgriShield-PaddyCropAI/1.0 (contact@agrishield.ai; OpenStreetMap Geocoder)"
BROWSER_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 AgriShield/1.0"


def geocode_query(query: str):
    """
    Geocodes a search string using a resilient multi-tier geocoding pipeline:
    1. OpenStreetMap Nominatim (Standard OSM Search)
    2. OpenStreetMap Photon (Komoot OSM Search - Excellent for POIs, universities, complex addresses)
    3. Open-Meteo Geocoding Service (Fast global municipality/place search)

    Returns a dict with:
        latitude (float)
        longitude (float)
        displayName (str)
        locationName (str)
        source (str)
    or None if no match is found.
    """
    if not query or not str(query).strip():
        return None

    cleaned_query = str(query).strip()

    # 1. OpenStreetMap Nominatim
    try:
        url = "https://nominatim.openstreetmap.org/search"
        headers = {"User-Agent": OSM_USER_AGENT}
        params = {
            "q": cleaned_query,
            "format": "json",
            "limit": 1,
            "addressdetails": 1
        }
        resp = requests.get(url, params=params, headers=headers, timeout=7)
        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, list) and len(data) > 0:
                first = data[0]
                lat = float(first["lat"])
                lon = float(first["lon"])
                display_name = first.get("display_name", cleaned_query)
                return {
                    "latitude": lat,
                    "longitude": lon,
                    "displayName": display_name,
                    "locationName": display_name,
                    "source": "OpenStreetMap Nominatim"
                }
    except Exception as e:
        logger.warning(f"Nominatim lookup notice for '{cleaned_query}': {e}")

    # 2. OpenStreetMap Photon (Komoot)
    try:
        url = "https://photon.komoot.io/api/"
        headers = {"User-Agent": BROWSER_USER_AGENT}
        params = {"q": cleaned_query, "limit": 1}
        resp = requests.get(url, params=params, headers=headers, timeout=8)
        if resp.status_code == 200:
            data = resp.json()
            features = data.get("features", [])
            if features:
                first = features[0]
                coords = first.get("geometry", {}).get("coordinates", [])
                props = first.get("properties", {})
                name_parts = [
                    props.get("name"),
                    props.get("street"),
                    props.get("city") or props.get("county") or props.get("district"),
                    props.get("state"),
                    props.get("country")
                ]
                display_name = ", ".join([p for p in name_parts if p]) or cleaned_query
                if len(coords) >= 2:
                    return {
                        "latitude": float(coords[1]),
                        "longitude": float(coords[0]),
                        "displayName": display_name,
                        "locationName": display_name,
                        "source": "OpenStreetMap Photon"
                    }
    except Exception as e:
        logger.warning(f"Photon fallback notice for '{cleaned_query}': {e}")

    # 3. Open-Meteo Geocoding
    try:
        first_token = cleaned_query.split(",")[0].strip()
        url = "https://geocoding-api.open-meteo.com/v1/search"
        headers = {"User-Agent": BROWSER_USER_AGENT}
        params = {"name": first_token, "count": 1, "language": "en", "format": "json"}
        resp = requests.get(url, params=params, headers=headers, timeout=6)
        if resp.status_code == 200:
            results = resp.json().get("results", [])
            if results:
                item = results[0]
                name_parts = [item.get("name"), item.get("admin1"), item.get("country")]
                display_name = ", ".join([p for p in name_parts if p]) or cleaned_query
                return {
                    "latitude": float(item["latitude"]),
                    "longitude": float(item["longitude"]),
                    "displayName": display_name,
                    "locationName": display_name,
                    "source": "Open-Meteo Geocoding"
                }
    except Exception as e:
        logger.warning(f"Open-Meteo geocoding fallback notice for '{cleaned_query}': {e}")

    return None
