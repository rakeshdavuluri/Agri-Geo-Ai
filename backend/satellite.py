import datetime
import numpy as np
import planetary_computer
from pystac_client import Client
import rasterio
from rasterio.enums import Resampling
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds


def get_satellite_data(latitude, longitude, acreage=6.5):
    """
    Searches Microsoft Planetary Computer STAC API for the most recent Sentinel-2 L2A scene
    covering the given latitude/longitude with cloud filtering (< 20% cloud cover preferred)
    over a reasonable date window (previous 30 days, expanding if necessary).
    
    Streams bands B02 (Blue), B04 (Red), B08 (NIR), and B11 (SWIR) to calculate
    surface reflectance and indices: NDVI, NDWI, and EVI.
    """
    catalog = Client.open(
        "https://planetarycomputer.microsoft.com/api/stac/v1"
    )

    bbox = [
        longitude - 0.05,
        latitude - 0.05,
        longitude + 0.05,
        latitude + 0.05
    ]

    now = datetime.datetime.now(datetime.timezone.utc)
    
    # Strategy 1: Previous 30 days with cloud cover < 20%
    start_30 = now - datetime.timedelta(days=30)
    dr_30 = f"{start_30.strftime('%Y-%m-%d')}/{now.strftime('%Y-%m-%d')}"
    
    try:
        search = catalog.search(
            collections=["sentinel-2-l2a"],
            bbox=bbox,
            datetime=dr_30,
            query={"eo:cloud_cover": {"lt": 20}},
            max_items=5
        )
        items = list(search.items())
    except Exception as e:
        print(f"STAC search strategy 1 error: {e}")
        items = []

    # Strategy 2: Previous 30 days without cloud constraint
    if not items:
        try:
            search = catalog.search(
                collections=["sentinel-2-l2a"],
                bbox=bbox,
                datetime=dr_30,
                max_items=10
            )
            items = list(search.items())
        except Exception as e:
            print(f"STAC search strategy 2 error: {e}")
            items = []

    # Strategy 3: Previous 90 days with cloud cover < 25%
    if not items:
        start_90 = now - datetime.timedelta(days=90)
        dr_90 = f"{start_90.strftime('%Y-%m-%d')}/{now.strftime('%Y-%m-%d')}"
        try:
            search = catalog.search(
                collections=["sentinel-2-l2a"],
                bbox=bbox,
                datetime=dr_90,
                query={"eo:cloud_cover": {"lt": 25}},
                max_items=10
            )
            items = list(search.items())
        except Exception as e:
            print(f"STAC search strategy 3 error: {e}")
            items = []

    # Strategy 4: Previous 90 days without cloud constraint
    if not items:
        start_90 = now - datetime.timedelta(days=90)
        dr_90 = f"{start_90.strftime('%Y-%m-%d')}/{now.strftime('%Y-%m-%d')}"
        try:
            search = catalog.search(
                collections=["sentinel-2-l2a"],
                bbox=bbox,
                datetime=dr_90,
                max_items=10
            )
            items = list(search.items())
        except Exception as e:
            print(f"STAC search strategy 4 error: {e}")
            items = []

    # Strategy 5: Full catalog fallback search
    if not items:
        try:
            search = catalog.search(
                collections=["sentinel-2-l2a"],
                bbox=bbox,
                max_items=5
            )
            items = list(search.items())
        except Exception as e:
            print(f"STAC search strategy 5 error: {e}")
            items = []

    if not items:
        raise ValueError(f"No Sentinel-2 imagery found for coordinates ({latitude}, {longitude}).")

    # Select optimal scene: prefer cloud cover < 20%, or select minimum cloud cover
    items_low_cloud = [it for it in items if it.properties.get("eo:cloud_cover", 100) < 20]
    if items_low_cloud:
        item = items_low_cloud[0]
    else:
        item = min(items, key=lambda it: it.properties.get("eo:cloud_cover", 100))

    cloud_cover = round(float(item.properties.get("eo:cloud_cover", 0.0)), 2)
    acq_date = item.datetime.strftime("%Y-%m-%d") if item.datetime else "Recent"
    acq_timestamp = item.datetime.isoformat() if item.datetime else None

    print(f"Using Sentinel-2 satellite image: {item.id}")
    print(f"Acquisition Date: {acq_date} | Cloud Cover: {cloud_cover}%")
    print(f"Target coordinates: Lat {latitude}, Lng {longitude}")

    min_lon = longitude - 0.01
    min_lat = latitude - 0.01
    max_lon = longitude + 0.01
    max_lat = latitude + 0.01

    def read_band(asset_key, target_shape=None):
        if asset_key not in item.assets:
            raise KeyError(f"Asset key '{asset_key}' not available in Sentinel-2 scene assets.")

        asset = item.assets[asset_key]
        signed_url = planetary_computer.sign(asset).href

        with rasterio.open(signed_url) as src:
            try:
                bounds = transform_bounds("EPSG:4326", src.crs, min_lon, min_lat, max_lon, max_lat)
                window = from_bounds(*bounds, transform=src.transform)
                window = window.intersection(rasterio.windows.Window(0, 0, src.width, src.height))
                
                if target_shape is not None:
                    band = src.read(1, window=window, out_shape=target_shape, resampling=Resampling.bilinear)
                else:
                    band = src.read(1, window=window)
            except Exception as e:
                print(f"Window read fallback for {asset_key}: {e}")
                if target_shape is not None:
                    band = src.read(1, out_shape=target_shape, resampling=Resampling.bilinear)
                else:
                    band = src.read(1, out_shape=(500, 500), resampling=Resampling.bilinear)

            return band.astype(float)

    # Download / Stream required bands
    b02 = read_band("B02")  # Blue band (490 nm, 10m)
    b04 = read_band("B04")  # Red band (665 nm, 10m)
    b08 = read_band("B08")  # Near-Infrared NIR band (842 nm, 10m)

    # Read B11 (SWIR band, 20m) resampled to match B08 (10m) shape
    target_shape = b08.shape
    b11 = read_band("B11", target_shape=target_shape)

    print("Downloaded bands: B02, B04, B08, B11")

    # Scale digital numbers to surface reflectance (0.0 to 1.0)
    b02_ref = b02 / 10000.0
    b04_ref = b04 / 10000.0
    b08_ref = b08 / 10000.0
    b11_ref = b11 / 10000.0

    # Calculate vegetation and water indices
    with np.errstate(divide='ignore', invalid='ignore'):
        # NDVI: (B08 - B04) / (B08 + B04)
        denom_ndvi = b08_ref + b04_ref
        ndvi_arr = np.where(denom_ndvi != 0, (b08_ref - b04_ref) / denom_ndvi, np.nan)
        ndvi_val = np.nanmean(ndvi_arr)

        # NDWI: (B08 - B11) / (B08 + B11)
        denom_ndwi = b08_ref + b11_ref
        ndwi_arr = np.where(denom_ndwi != 0, (b08_ref - b11_ref) / denom_ndwi, np.nan)
        ndwi_val = np.nanmean(ndwi_arr)

        # EVI: 2.5 * ((B08 - B04) / (B08 + 6*B04 - 7.5*B02 + 1))
        denom_evi = b08_ref + 6.0 * b04_ref - 7.5 * b02_ref + 1.0
        evi_arr = np.where(denom_evi != 0, 2.5 * ((b08_ref - b04_ref) / denom_evi), np.nan)
        evi_val = np.nanmean(evi_arr)

    ndvi = round(float(ndvi_val), 3) if not np.isnan(ndvi_val) else 0.0
    ndwi = round(float(ndwi_val), 3) if not np.isnan(ndwi_val) else 0.0
    evi = round(float(evi_val), 3) if not np.isnan(evi_val) else 0.0

    # Calculate spatial affected-area percentage restricted to the registered farm boundary (6.5 acres approximation)
    side_m = np.sqrt(float(acreage) * 4046.86)
    d_lat = (side_m / 2.0) / 111320.0
    d_lon = (side_m / 2.0) / (111320.0 * np.cos(np.radians(latitude)))

    H, W = ndvi_arr.shape
    lat_span = max_lat - min_lat
    lon_span = max_lon - min_lon

    r_start = max(0, int(((max_lat - (latitude + d_lat)) / lat_span) * H))
    r_end = min(H, int(((max_lat - (latitude - d_lat)) / lat_span) * H) + 1)
    c_start = max(0, int((((longitude - d_lon) - min_lon) / lon_span) * W))
    c_end = min(W, int((((longitude + d_lon) - min_lon) / lon_span) * W) + 1)

    farm_ndvi = ndvi_arr[r_start:r_end, c_start:c_end]

    # Calculate affected pixels within the actual farm boundary
    valid_mask = np.isfinite(farm_ndvi) & (farm_ndvi > 0.05)
    valid_farm_pixels = farm_ndvi[valid_mask]
    if len(valid_farm_pixels) > 0:
        affected_pixels = np.sum(valid_farm_pixels < 0.40)
        affected_pct = round(
            float((affected_pixels / len(valid_farm_pixels)) * 100),
            1
        )
    else:
        affected_pct = 0.0

    affected_pct = max(0.0, min(100.0, affected_pct))

    print(f"Calculated Real Sentinel-2 NDVI: {ndvi}, NDWI: {ndwi}, EVI: {evi}, Farm Affected Area: {affected_pct}% (boundary {farm_ndvi.shape})")

    return {
        "ndvi": ndvi,
        "ndwi": ndwi,
        "evi": evi,
        "affectedAreaPercentage": affected_pct,
        "affectedAreaMethod": "Sentinel-2 NDVI spatial pixel ratio within farm boundary",
        "affectedAreaThreshold": 0.40,
        "source": "Sentinel-2 L2A Satellite Data",
        "isFallback": False,
        "dataAvailable": True,
        "analysisQuality": "LIVE_SENTINEL_2",
        "satelliteData": {
            "satellite": "Sentinel-2",
            "collection": "sentinel-2-l2a",
            "sceneId": item.id,
            "acquisitionDate": acq_date,
            "acquisitionTimestamp": acq_timestamp,
            "cloudCover": cloud_cover,
            "latitude": latitude,
            "longitude": longitude,
            "dataSource": "Microsoft Planetary Computer",
            "affectedAreaPercentage": affected_pct,
            "affectedAreaMethod": "Sentinel-2 NDVI spatial pixel ratio within farm boundary",
            "affectedAreaThreshold": 0.40,
            "isFallback": False,
            "dataAvailable": True,
            "analysisQuality": "LIVE_SENTINEL_2"
        }
    }