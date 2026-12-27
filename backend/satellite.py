import datetime
import json
import numpy as np
import planetary_computer
from pystac_client import Client
import pyproj
import rasterio
from rasterio.enums import Resampling
from rasterio.features import geometry_mask
from rasterio.transform import array_bounds
from rasterio.warp import reproject, transform_bounds, transform_geom
from rasterio.windows import Window, from_bounds
from shapely.geometry import box, mapping, shape
from shapely.ops import transform as shapely_transform


# Sentinel-2 L2A Scene Classification Layer (SCL) classes to exclude:
# 0: No Data, 1: Saturated/Defective, 3: Cloud Shadows,
# 8: Cloud Medium Probability, 9: Cloud High Probability, 10: Thin Cirrus
INVALID_SCL_CLASSES = (0, 1, 3, 8, 9, 10)

APPROXIMATE_BOUNDARY_LIMITATION = (
    "No exact farm boundary polygon is stored. A single GPS coordinate and acreage "
    "cannot represent the true field shape, orientation, or parcel edges, so indices "
    "are sampled from an approximate square footprint around the GPS pin and may "
    "include adjacent non-farm land. Draw or provide a farm boundary polygon for exact masking."
)


def parse_boundary_geometry(boundary_polygon):
    """
    Validates and normalizes a farm boundary polygon into an EPSG:4326 GeoJSON geometry dict.

    Supports:
    - GeoJSON Polygon / MultiPolygon dict
    - GeoJSON Feature dict containing a Polygon / MultiPolygon geometry
    - JSON string representing any of the above
    - List of {lat, lng} / {latitude, longitude} vertex objects (at least 3 vertices)
    """
    if boundary_polygon is None or boundary_polygon == "":
        raise ValueError("Empty boundary polygon.")

    raw = boundary_polygon
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValueError(f"Invalid boundary JSON: {exc}") from exc

    geom_dict = None
    if isinstance(raw, dict):
        if raw.get("type") == "Feature":
            geom_dict = raw.get("geometry")
        elif raw.get("type") in ("Polygon", "MultiPolygon"):
            geom_dict = raw
        else:
            raise ValueError("GeoJSON boundary must be a Polygon, MultiPolygon, or Feature.")
    elif isinstance(raw, list):
        if len(raw) < 3:
            raise ValueError("Boundary coordinate list must contain at least 3 vertices.")
        ring = []
        for pt in raw:
            if isinstance(pt, dict) and ("lat" in pt or "latitude" in pt) and ("lng" in pt or "lon" in pt or "longitude" in pt):
                lat_v = float(pt.get("lat") if "lat" in pt else pt.get("latitude"))
                lng_v = float(pt.get("lng") if "lng" in pt else pt.get("lon", pt.get("longitude")))
                ring.append([lng_v, lat_v])
            else:
                raise ValueError("List vertices must be objects with lat and lng keys.")
        if ring[0] != ring[-1]:
            ring.append(ring[0])
        geom_dict = {"type": "Polygon", "coordinates": [ring]}
    else:
        raise ValueError("Unsupported boundaryPolygon format.")

    if not geom_dict or geom_dict.get("type") not in ("Polygon", "MultiPolygon"):
        raise ValueError("Boundary geometry must be a Polygon or MultiPolygon.")

    try:
        geom = shape(geom_dict)
    except Exception as exc:
        raise ValueError(f"Could not construct geometry from boundary: {exc}") from exc

    if geom.is_empty:
        raise ValueError("Boundary geometry is empty.")

    if not geom.is_valid:
        geom = geom.buffer(0)

    if geom.is_empty or geom.geom_type not in ("Polygon", "MultiPolygon") or geom.area <= 0:
        raise ValueError("Boundary geometry must have a non-zero area.")

    minx, miny, maxx, maxy = geom.bounds
    if not (-180.0 <= minx <= 180.0 and -180.0 <= maxx <= 180.0 and -90.0 <= miny <= 90.0 and -90.0 <= maxy <= 90.0):
        raise ValueError("Boundary coordinates must be valid WGS84 longitude/latitude degrees.")

    return mapping(geom)


def build_approximate_point_buffer(latitude, longitude, acreage=6.5):
    """
    Builds an explicitly approximate square sampling footprint centered on (latitude, longitude)
    sized from acreage when no exact farm boundary polygon is stored.
    Uses a local metric Azimuthal Equidistant projection so the area matches square meters.
    """
    try:
        acres_val = float(acreage) if acreage is not None else 6.5
    except (ValueError, TypeError):
        acres_val = 6.5
    acres_val = max(0.1, acres_val)

    # Clamp side length to at least 30m so multiple 10m Sentinel-2 pixels are covered
    side_m = max(30.0, float(np.sqrt(acres_val * 4046.86)))
    half_m = side_m / 2.0

    local_aeqd = pyproj.CRS.from_proj4(
        f"+proj=aeqd +lat_0={float(latitude)} +lon_0={float(longitude)} +datum=WGS84 +units=m +no_defs"
    )
    to_wgs84 = pyproj.Transformer.from_crs(local_aeqd, "EPSG:4326", always_xy=True).transform
    metric_square = box(-half_m, -half_m, half_m, half_m)
    wgs84_poly = shapely_transform(to_wgs84, metric_square)
    return mapping(wgs84_poly)


def _read_aligned_band(src, ref_win, ref_shape, ref_transform, ref_crs, resampling=Resampling.bilinear, is_mask_band=False):
    """
    Reads a single-band raster cropped to ref_win and spatially aligned to (ref_shape, ref_transform, ref_crs).
    For 10m Sentinel-2 bands sharing the exact B08 grid, reads the window directly without resampling.
    For 20m bands (B11, SCL), reads only the intersecting source window and reprojects onto the 10m grid.
    """
    if src.crs == ref_crs and src.transform == ref_transform:
        arr = src.read(1, window=ref_win).astype(np.float64)
        if not is_mask_band and src.nodata is not None:
            arr[arr == float(src.nodata)] = np.nan
        return arr

    ref_bounds = array_bounds(ref_shape[0], ref_shape[1], ref_transform)
    src_bounds = transform_bounds(ref_crs, src.crs, *ref_bounds, densify_pts=21)
    src_win = from_bounds(*src_bounds, transform=src.transform)
    # Pad by 2 pixels to avoid edge artifacts during bilinear resampling
    col_off = int(np.floor(src_win.col_off)) - 2
    row_off = int(np.floor(src_win.row_off)) - 2
    col_end = int(np.ceil(src_win.col_off + src_win.width)) + 2
    row_end = int(np.ceil(src_win.row_off + src_win.height)) + 2
    padded_win = Window(col_off, row_off, col_end - col_off, row_end - row_off).intersection(
        Window(0, 0, src.width, src.height)
    )
    if padded_win.width <= 0 or padded_win.height <= 0:
        raise ValueError("Target boundary window is outside band raster coverage.")

    src_data = src.read(1, window=padded_win).astype(np.float64)
    src_win_transform = src.window_transform(padded_win)

    dst = np.full(ref_shape, np.nan, dtype=np.float64)
    src_nodata = None if is_mask_band else (float(src.nodata) if src.nodata is not None else None)
    reproject(
        source=src_data,
        destination=dst,
        src_transform=src_win_transform,
        src_crs=src.crs,
        src_nodata=src_nodata,
        dst_transform=ref_transform,
        dst_crs=ref_crs,
        dst_nodata=np.nan,
        resampling=resampling,
    )
    return dst


def _extract_band_scaling(item, band_key, src=None):
    """
    Reads per-band radiometric scaling metadata (scale, offset, nodata) from
    STAC asset 'raster:bands'. Falls back safely to standard Sentinel-2 L2A
    defaults (scale=0.0001, offset=0.0) when metadata is absent.
    """
    scale = 0.0001
    offset = 0.0
    nodata = float(src.nodata) if (src is not None and src.nodata is not None) else 0.0

    asset = item.assets.get(band_key) if (item is not None and getattr(item, "assets", None)) else None
    extra = getattr(asset, "extra_fields", None) if asset is not None else None
    raster_bands = extra.get("raster:bands") if isinstance(extra, dict) else None

    if isinstance(raster_bands, list) and raster_bands and isinstance(raster_bands[0], dict):
        rb = raster_bands[0]
        if rb.get("scale") is not None:
            scale = float(rb["scale"])
        if rb.get("offset") is not None:
            offset = float(rb["offset"])
        if rb.get("nodata") is not None:
            nodata = float(rb["nodata"])
    elif src is not None:
        src_scales = getattr(src, "scales", None)
        src_offsets = getattr(src, "offsets", None)
        if src_scales and src_scales[0] not in (None, 1.0):
            scale = float(src_scales[0])
        if src_offsets and src_offsets[0] not in (None, 0.0):
            offset = float(src_offsets[0])

    return {"scale": scale, "offset": offset, "nodata": nodata}


def extract_masked_indices(b02_src, b04_src, b08_src, b11_src, boundary_geom_wgs84, scl_src=None, band_scaling=None):
    """
    Masks Sentinel-2 bands strictly to boundary_geom_wgs84, applies per-band
    STAC reflectance scaling (DN * scale + offset), filters invalid/cloudy pixels,
    and calculates NDVI, NDWI, EVI, and spatial affected area percentage.
    """
    geom_in_crs = transform_geom("EPSG:4326", b08_src.crs, boundary_geom_wgs84)
    geom_shape = shape(geom_in_crs)
    if geom_shape.is_empty:
        raise ValueError("Transformed farm boundary geometry is empty.")

    minx, miny, maxx, maxy = geom_shape.bounds
    raw_win = from_bounds(minx, miny, maxx, maxy, transform=b08_src.transform)
    col_off = int(np.floor(raw_win.col_off))
    row_off = int(np.floor(raw_win.row_off))
    col_end = int(np.ceil(raw_win.col_off + raw_win.width))
    row_end = int(np.ceil(raw_win.row_off + raw_win.height))

    ref_win = Window(col_off, row_off, col_end - col_off, row_end - row_off).intersection(
        Window(0, 0, b08_src.width, b08_src.height)
    )
    if ref_win.width <= 0 or ref_win.height <= 0:
        raise ValueError("Farm boundary lies outside the Sentinel-2 scene extent.")

    ref_transform = b08_src.window_transform(ref_win)
    ref_shape = (int(ref_win.height), int(ref_win.width))

    inside_mask = geometry_mask(
        [geom_in_crs],
        out_shape=ref_shape,
        transform=ref_transform,
        invert=True,
        all_touched=False,
    )
    if int(np.sum(inside_mask)) == 0:
        inside_mask = geometry_mask(
            [geom_in_crs],
            out_shape=ref_shape,
            transform=ref_transform,
            invert=True,
            all_touched=True,
        )
    total_boundary_pixels = int(np.sum(inside_mask))
    if total_boundary_pixels == 0:
        raise ValueError("Farm boundary covers zero pixels on the Sentinel-2 10m grid.")

    b08 = _read_aligned_band(b08_src, ref_win, ref_shape, ref_transform, b08_src.crs, resampling=Resampling.bilinear)
    b04 = _read_aligned_band(b04_src, ref_win, ref_shape, ref_transform, b08_src.crs, resampling=Resampling.bilinear)
    b02 = _read_aligned_band(b02_src, ref_win, ref_shape, ref_transform, b08_src.crs, resampling=Resampling.bilinear)
    b11 = _read_aligned_band(b11_src, ref_win, ref_shape, ref_transform, b08_src.crs, resampling=Resampling.nearest)

    scl_arr = None
    if scl_src is not None:
        scl_arr = _read_aligned_band(
            scl_src,
            ref_win,
            ref_shape,
            ref_transform,
            b08_src.crs,
            resampling=Resampling.nearest,
            is_mask_band=True,
        )

    scaling_map = band_scaling or {}
    b02_cfg = scaling_map.get("B02") or _extract_band_scaling(None, "B02", src=b02_src)
    b04_cfg = scaling_map.get("B04") or _extract_band_scaling(None, "B04", src=b04_src)
    b08_cfg = scaling_map.get("B08") or _extract_band_scaling(None, "B08", src=b08_src)
    b11_cfg = scaling_map.get("B11") or _extract_band_scaling(None, "B11", src=b11_src)

    # Apply per-band STAC reflectance formula: Reflectance = DN * scale + offset
    b02_raw_ref = b02 * b02_cfg["scale"] + b02_cfg["offset"]
    b04_raw_ref = b04 * b04_cfg["scale"] + b04_cfg["offset"]
    b08_raw_ref = b08 * b08_cfg["scale"] + b08_cfg["offset"]
    b11_raw_ref = b11 * b11_cfg["scale"] + b11_cfg["offset"]

    # Pixel validity strictly inside the boundary:
    # - finite raw DN > 0 and != band nodata (rejects nodata fill 0 before offset)
    # - < 65535 raw DN and raw reflectance <= 1.2 (rejects saturated/overflow fill)
    # - >= -0.05 raw reflectance (allows dark vegetation/water near zero, rejects corrupt negatives)
    def _is_band_valid(raw_dn, raw_ref, nodata_val):
        mask = (
            np.isfinite(raw_dn)
            & (raw_dn > 0.0)
            & (raw_dn < 65535.0)
            & np.isfinite(raw_ref)
            & (raw_ref >= -0.05)
            & (raw_ref <= 1.2)
        )
        if nodata_val is not None:
            mask = mask & (raw_dn != nodata_val)
        return mask

    band_valid = (
        _is_band_valid(b02, b02_raw_ref, b02_cfg.get("nodata"))
        & _is_band_valid(b04, b04_raw_ref, b04_cfg.get("nodata"))
        & _is_band_valid(b08, b08_raw_ref, b08_cfg.get("nodata"))
        & _is_band_valid(b11, b11_raw_ref, b11_cfg.get("nodata"))
    )

    b02_ref = np.clip(b02_raw_ref, 0.0, 1.2)
    b04_ref = np.clip(b04_raw_ref, 0.0, 1.2)
    b08_ref = np.clip(b08_raw_ref, 0.0, 1.2)
    b11_ref = np.clip(b11_raw_ref, 0.0, 1.2)

    if scl_arr is not None:
        scl_valid = np.isfinite(scl_arr) & (~np.isin(np.round(scl_arr), INVALID_SCL_CLASSES))
    else:
        scl_valid = np.ones(ref_shape, dtype=bool)

    valid_pixel_mask = inside_mask & band_valid & scl_valid
    valid_pixel_count = int(np.sum(valid_pixel_mask))
    if valid_pixel_count == 0:
        raise ValueError("No valid cloud-free Sentinel-2 pixels found inside the farm boundary.")

    with np.errstate(divide="ignore", invalid="ignore"):
        denom_ndvi = b08_ref + b04_ref
        ndvi_valid = valid_pixel_mask & (np.abs(denom_ndvi) > 1e-6)
        ndvi_arr = np.where(ndvi_valid, (b08_ref - b04_ref) / denom_ndvi, np.nan)

        denom_ndwi = b08_ref + b11_ref
        ndwi_valid = valid_pixel_mask & (np.abs(denom_ndwi) > 1e-6)
        ndwi_arr = np.where(ndwi_valid, (b08_ref - b11_ref) / denom_ndwi, np.nan)

        denom_evi = b08_ref + 6.0 * b04_ref - 7.5 * b02_ref + 1.0
        evi_raw = np.where(
            valid_pixel_mask & (np.abs(denom_evi) > 1e-6),
            2.5 * ((b08_ref - b04_ref) / denom_evi),
            np.nan,
        )
        evi_valid = valid_pixel_mask & np.isfinite(evi_raw) & (evi_raw >= -1.0) & (evi_raw <= 1.5)
        evi_arr = np.where(evi_valid, evi_raw, np.nan)

    if not np.any(ndvi_valid) or not np.any(ndwi_valid) or not np.any(evi_valid):
        raise ValueError("Spectral index calculation produced no valid pixels inside the farm boundary.")

    ndvi_mean = float(np.mean(ndvi_arr[ndvi_valid]))
    ndwi_mean = float(np.mean(ndwi_arr[ndwi_valid]))
    evi_mean = float(np.mean(evi_arr[evi_valid]))

    if not (np.isfinite(ndvi_mean) and np.isfinite(ndwi_mean) and np.isfinite(evi_mean)):
        raise ValueError("Spectral index averages were non-finite.")

    valid_ndvi_pixels = ndvi_arr[ndvi_valid]
    affected_pixels = int(np.sum(valid_ndvi_pixels < 0.40))
    affected_pct = round(float((affected_pixels / len(valid_ndvi_pixels)) * 100.0), 1)
    affected_pct = max(0.0, min(100.0, affected_pct))

    return {
        "ndvi": round(ndvi_mean, 3),
        "ndwi": round(ndwi_mean, 3),
        "evi": round(evi_mean, 3),
        "affectedAreaPercentage": affected_pct,
        "validPixelCount": valid_pixel_count,
        "totalBoundaryPixels": total_boundary_pixels,
        "excludedInvalidPixels": total_boundary_pixels - valid_pixel_count,
    }


def _sort_sentinel_items(items):
    # Prefer low-cloud (< 20%) newest scenes first, then lowest cloud cover overall
    low_cloud = sorted(
        [it for it in items if it.properties.get("eo:cloud_cover", 100) < 20],
        key=lambda it: it.datetime.timestamp() if it.datetime else 0.0,
        reverse=True,
    )
    remaining = sorted(
        [it for it in items if it not in low_cloud],
        key=lambda it: it.properties.get("eo:cloud_cover", 100),
    )
    return low_cloud + remaining


def _search_sentinel_items(latitude, longitude, boundary_geom_wgs84=None, sowing_date=None):
    catalog = Client.open("https://planetarycomputer.microsoft.com/api/stac/v1")

    if boundary_geom_wgs84 is not None:
        geom = shape(boundary_geom_wgs84)
        minx, miny, maxx, maxy = geom.bounds
        bbox = [minx - 0.01, miny - 0.01, maxx + 0.01, maxy + 0.01]
    else:
        bbox = [
            longitude - 0.05,
            latitude - 0.05,
            longitude + 0.05,
            latitude + 0.05,
        ]

    now = datetime.datetime.now(datetime.timezone.utc)

    start_30 = now - datetime.timedelta(days=30)
    dr_30 = f"{start_30.strftime('%Y-%m-%d')}/{now.strftime('%Y-%m-%d')}"
    start_90 = now - datetime.timedelta(days=90)
    dr_90 = f"{start_90.strftime('%Y-%m-%d')}/{now.strftime('%Y-%m-%d')}"

    search_strategies = [
        {"datetime": dr_30, "query": {"eo:cloud_cover": {"lt": 20}}, "max_items": 8},
        {"datetime": dr_30, "max_items": 10},
        {"datetime": dr_90, "query": {"eo:cloud_cover": {"lt": 25}}, "max_items": 10},
        {"datetime": dr_90, "max_items": 10},
        {"max_items": 8},
    ]

    candidate_items = []
    for idx, kwargs in enumerate(search_strategies, start=1):
        try:
            search = catalog.search(collections=["sentinel-2-l2a"], bbox=bbox, **kwargs)
            candidate_items = list(search.items())
            if candidate_items:
                break
        except Exception as exc:
            print(f"STAC search strategy {idx} error: {exc}")
            candidate_items = []

    sorted_items = _sort_sentinel_items(candidate_items)
    if not sorted_items:
        raise ValueError(f"No Sentinel-2 imagery found for coordinates ({latitude}, {longitude}).")

    return sorted_items


def get_satellite_data(latitude, longitude, acreage=6.5, boundary_polygon=None, sowing_date=None):
    """
    Fetches Sentinel-2 L2A imagery from Microsoft Planetary Computer and computes
    NDVI, NDWI, EVI, and affected area percentage strictly from valid pixels inside
    the farm boundary.
    """
    lat = float(latitude)
    lon = float(longitude)

    if boundary_polygon is not None and boundary_polygon != "":
        boundary_geom_wgs84 = parse_boundary_geometry(boundary_polygon)
        has_exact_boundary = True
        boundary_mode = "EXACT_FARM_POLYGON"
        boundary_source = "Saved Farm Boundary Polygon"
        boundary_limitation = None
        affected_method = "Sentinel-2 NDVI spatial pixel ratio inside exact farm boundary polygon"
    else:
        boundary_geom_wgs84 = build_approximate_point_buffer(lat, lon, acreage=acreage)
        has_exact_boundary = False
        boundary_mode = "APPROXIMATE_POINT_BUFFER"
        boundary_source = "GPS Coordinate + Acreage Approximation (No Polygon Stored)"
        boundary_limitation = APPROXIMATE_BOUNDARY_LIMITATION
        affected_method = "Sentinel-2 NDVI spatial pixel ratio within approximate point-centered footprint"

    candidate_items = _search_sentinel_items(
        lat,
        lon,
        boundary_geom_wgs84=boundary_geom_wgs84,
        sowing_date=sowing_date,
    )

    last_error = None
    selected_item = None
    metrics = None

    for item in candidate_items[:5]:
        try:
            for required_key in ("B02", "B04", "B08", "B11"):
                if required_key not in item.assets:
                    raise KeyError(f"Asset key '{required_key}' not available in Sentinel-2 scene assets.")

            b02_href = planetary_computer.sign(item.assets["B02"]).href
            b04_href = planetary_computer.sign(item.assets["B04"]).href
            b08_href = planetary_computer.sign(item.assets["B08"]).href
            b11_href = planetary_computer.sign(item.assets["B11"]).href
            scl_href = planetary_computer.sign(item.assets["SCL"]).href if "SCL" in item.assets else None

            with rasterio.open(b08_href) as b08_src, \
                 rasterio.open(b04_href) as b04_src, \
                 rasterio.open(b02_href) as b02_src, \
                 rasterio.open(b11_href) as b11_src:
                band_scaling = {
                    "B02": _extract_band_scaling(item, "B02", src=b02_src),
                    "B04": _extract_band_scaling(item, "B04", src=b04_src),
                    "B08": _extract_band_scaling(item, "B08", src=b08_src),
                    "B11": _extract_band_scaling(item, "B11", src=b11_src),
                }
                if scl_href:
                    try:
                        with rasterio.open(scl_href) as scl_src:
                            metrics = extract_masked_indices(
                                b02_src,
                                b04_src,
                                b08_src,
                                b11_src,
                                boundary_geom_wgs84,
                                scl_src=scl_src,
                                band_scaling=band_scaling,
                            )
                    except Exception as scl_exc:
                        print(f"Notice: SCL mask unavailable for {item.id} ({scl_exc}), using reflectance validity checks.")
                        metrics = extract_masked_indices(
                            b02_src,
                            b04_src,
                            b08_src,
                            b11_src,
                            boundary_geom_wgs84,
                            scl_src=None,
                            band_scaling=band_scaling,
                        )
                else:
                    metrics = extract_masked_indices(
                        b02_src,
                        b04_src,
                        b08_src,
                        b11_src,
                        boundary_geom_wgs84,
                        scl_src=None,
                        band_scaling=band_scaling,
                    )

            selected_item = item
            break
        except Exception as exc:
            last_error = exc
            print(f"Scene {item.id} skipped for boundary mask: {exc}")

    if selected_item is None or metrics is None:
        raise ValueError(f"Unable to extract valid Sentinel-2 pixels inside farm boundary: {last_error}")

    cloud_cover = round(float(selected_item.properties.get("eo:cloud_cover", 0.0)), 2)
    acq_date = selected_item.datetime.strftime("%Y-%m-%d") if selected_item.datetime else "Recent"
    acq_timestamp = selected_item.datetime.isoformat() if selected_item.datetime else None

    print(
        f"Calculated Sentinel-2 ({boundary_mode}) for {selected_item.id} | "
        f"NDVI: {metrics['ndvi']}, NDWI: {metrics['ndwi']}, EVI: {metrics['evi']}, "
        f"Affected Area: {metrics['affectedAreaPercentage']}% | "
        f"Valid Pixels: {metrics['validPixelCount']}/{metrics['totalBoundaryPixels']}"
    )

    return {
        "ndvi": metrics["ndvi"],
        "ndwi": metrics["ndwi"],
        "evi": metrics["evi"],
        "affectedAreaPercentage": metrics["affectedAreaPercentage"],
        "affectedAreaMethod": affected_method,
        "affectedAreaThreshold": 0.40,
        "boundaryMode": boundary_mode,
        "isApproximateBoundary": not has_exact_boundary,
        "boundarySource": boundary_source,
        "boundaryLimitation": boundary_limitation,
        "validPixelCount": metrics["validPixelCount"],
        "totalBoundaryPixels": metrics["totalBoundaryPixels"],
        "excludedInvalidPixels": metrics["excludedInvalidPixels"],
        "source": "Sentinel-2 L2A Satellite Data",
        "isFallback": False,
        "dataAvailable": True,
        "analysisQuality": "LIVE_SENTINEL_2",
        "satelliteData": {
            "satellite": "Sentinel-2",
            "collection": "sentinel-2-l2a",
            "sceneId": selected_item.id,
            "acquisitionDate": acq_date,
            "acquisitionTimestamp": acq_timestamp,
            "cloudCover": cloud_cover,
            "latitude": lat,
            "longitude": lon,
            "dataSource": "Microsoft Planetary Computer",
            "affectedAreaPercentage": metrics["affectedAreaPercentage"],
            "affectedAreaMethod": affected_method,
            "affectedAreaThreshold": 0.40,
            "boundaryMode": boundary_mode,
            "isApproximateBoundary": not has_exact_boundary,
            "boundarySource": boundary_source,
            "boundaryLimitation": boundary_limitation,
            "validPixelCount": metrics["validPixelCount"],
            "totalBoundaryPixels": metrics["totalBoundaryPixels"],
            "excludedInvalidPixels": metrics["excludedInvalidPixels"],
            "isFallback": False,
            "dataAvailable": True,
            "analysisQuality": "LIVE_SENTINEL_2",
        },
    }
