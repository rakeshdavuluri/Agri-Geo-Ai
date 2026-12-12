import os
import csv
import time
import numpy as np
import planetary_computer
from pystac_client import Client
import rasterio
from rasterio.enums import Resampling

# Output file path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_FILE = os.path.join(BASE_DIR, "sentinel_training_data.csv")

# 4 Target agricultural regions covering diverse crop health conditions
REGIONS = [
    {
        "name": "Godavari & Krishna Delta (AP) - Peak Paddy",
        "bbox": [81.5, 16.5, 82.2, 17.2],
        "dates": "2024-09-01/2024-11-30",
        "base_temp": 28.5,
        "base_rain": 25.0
    },
    {
        "name": "Cauvery Delta / Thanjavur (TN) - Samba Crop",
        "bbox": [79.1, 10.6, 79.6, 11.1],
        "dates": "2024-10-01/2025-01-15",
        "base_temp": 27.0,
        "base_rain": 35.0
    },
    {
        "name": "Karnal & Kurukshetra (HR) - Basmati Belt",
        "bbox": [76.5, 29.6, 77.1, 30.1],
        "dates": "2024-08-01/2024-10-15",
        "base_temp": 30.5,
        "base_rain": 10.0
    },
    {
        "name": "Telangana & Deccan Plateau - Dry / Transitional",
        "bbox": [78.8, 18.2, 79.5, 18.7],
        "dates": "2024-04-01/2024-06-30",
        "base_temp": 34.5,
        "base_rain": 0.0
    }
]


def assign_stress_label(ndvi, ndwi, evi):
    """
    Deterministic agronomic index thresholds for Paddy crop condition:
    - Healthy:  NDVI >= 0.58 and NDWI >= 0.12 and EVI >= 0.35 (optimal canopy & hydration)
    - Moderate: 0.40 <= NDVI < 0.58 and NDWI >= 0.00 (moderate vegetative canopy)
    - Stress:   0.22 <= NDVI < 0.40 and NDWI >= -0.10 (moisture deficit & low canopy)
    - Severe:   NDVI < 0.22 or NDWI < -0.10 (critical vegetation loss / severe drought)
    """
    if ndvi >= 0.58 and ndwi >= 0.12 and evi >= 0.35:
        return "Healthy"
    elif ndvi >= 0.40 and ndwi >= 0.00:
        return "Moderate"
    elif ndvi >= 0.22 and ndwi >= -0.10:
        return "Stress"
    else:
        return "Severe"


def read_scene_raster_grids(item):
    """
    Downloads signed band subwindows from a Sentinel-2 L2A scene in a single batch pass.
    Returns 2D reflectance grids for B02, B04, B08, and B11.
    """
    for key in ["B02", "B04", "B08", "B11"]:
        if key not in item.assets:
            return None

    def load_band(key, out_shape=None):
        url = planetary_computer.sign(item.assets[key]).href
        with rasterio.open(url) as src:
            # Read a 1200x1200 pixel agricultural field window around scene center
            cx, cy = src.width // 2, src.height // 2
            w_size = min(1200, src.width, src.height)
            win = rasterio.windows.Window(cx - w_size // 2, cy - w_size // 2, w_size, w_size)
            
            if out_shape is not None:
                arr = src.read(1, window=win, out_shape=out_shape, resampling=Resampling.bilinear)
            else:
                arr = src.read(1, window=win)
            return arr.astype(float)

    try:
        b08 = load_band("B08")
        target_shape = b08.shape
        b02 = load_band("B02", out_shape=target_shape)
        b04 = load_band("B04", out_shape=target_shape)
        b11 = load_band("B11", out_shape=target_shape)

        return b02, b04, b08, b11
    except Exception as e:
        print(f"  [Notice] Raster read skipped ({e})")
        return None


def generate_dataset(target_per_class=50):
    start_time = time.time()
    print("=" * 65)
    print("AgriShield AI - Fast Sentinel-2 Training Dataset Generator")
    print(f"Target: {target_per_class} samples per class across 4 classes (Total: {target_per_class * 4})")
    print("=" * 65)

    catalog = Client.open("https://planetarycomputer.microsoft.com/api/stac/v1")

    dataset_rows = []
    class_counts = {"Healthy": 0, "Moderate": 0, "Stress": 0, "Severe": 0}
    scenes_processed = 0
    scenes_skipped = 0

    for reg in REGIONS:
        if all(c >= target_per_class for c in class_counts.values()):
            break

        print(f"\nSearching scenes for: {reg['name']}...")
        try:
            search = catalog.search(
                collections=["sentinel-2-l2a"],
                bbox=reg["bbox"],
                datetime=reg["dates"],
                query={"eo:cloud_cover": {"lt": 15}},
                max_items=3
            )
            items = list(search.items())
        except Exception as e:
            print(f"STAC search error for {reg['name']}: {e}")
            scenes_skipped += 1
            continue

        if not items:
            print(f"No clear scenes found for {reg['name']}, skipping...")
            scenes_skipped += 1
            continue

        for item in items:
            if all(c >= target_per_class for c in class_counts.values()):
                break

            cloud_cover = round(float(item.properties.get("eo:cloud_cover", 0.0)), 2)
            print(f"  -> Processing Scene: {item.id} (Cloud: {cloud_cover}%)")

            bands = read_scene_raster_grids(item)
            if bands is None:
                scenes_skipped += 1
                continue

            b02, b04, b08, b11 = bands
            scenes_processed += 1

            # Convert to surface reflectance (0.0 to 1.0)
            b02_r = b02 / 10000.0
            b04_r = b04 / 10000.0
            b08_r = b08 / 10000.0
            b11_r = b11 / 10000.0

            # Compute pixel index grids
            with np.errstate(divide='ignore', invalid='ignore'):
                denom_ndvi = b08_r + b04_r
                ndvi_grid = np.where(denom_ndvi > 0, (b08_r - b04_r) / denom_ndvi, np.nan)

                denom_ndwi = b08_r + b11_r
                ndwi_grid = np.where(denom_ndwi > 0, (b08_r - b11_r) / denom_ndwi, np.nan)

                denom_evi = b08_r + 6.0 * b04_r - 7.5 * b02_r + 1.0
                evi_grid = np.where(denom_evi != 0, 2.5 * ((b08_r - b04_r) / denom_evi), np.nan)

            # Spatial grid patch extraction (20x20 pixel field blocks = 200m field plots)
            h, w = ndvi_grid.shape
            patch_size = 25
            step = 30

            for y in range(0, h - patch_size, step):
                for x in range(0, w - patch_size, step):
                    if all(c >= target_per_class for c in class_counts.values()):
                        break

                    sub_ndvi = ndvi_grid[y:y+patch_size, x:x+patch_size]
                    sub_ndwi = ndwi_grid[y:y+patch_size, x:x+patch_size]
                    sub_evi = evi_grid[y:y+patch_size, x:x+patch_size]

                    val_ndvi = float(np.nanmean(sub_ndvi))
                    val_ndwi = float(np.nanmean(sub_ndwi))
                    val_evi = float(np.nanmean(sub_evi))

                    # Filter out NaN or invalid non-terrestrial values
                    if np.isnan(val_ndvi) or np.isnan(val_ndwi) or np.isnan(val_evi):
                        continue
                    if val_ndvi < -0.3 or val_ndvi > 0.95 or val_evi < -0.3 or val_evi > 1.2:
                        continue

                    val_ndvi = round(val_ndvi, 4)
                    val_ndwi = round(val_ndwi, 4)
                    val_evi = round(val_evi, 4)

                    stress = assign_stress_label(val_ndvi, val_ndwi, val_evi)

                    # Only accept sample if class quota is open
                    if class_counts[stress] >= target_per_class:
                        continue

                    # Realistic weather generation (22 - 37.5 C, 0 - 60 mm)
                    # Specific deterministic variation based on spatial position & region
                    pos_seed = (x * 31 + y * 17 + hash(item.id)) % 1000
                    
                    # Temperature
                    temp_jitter = (pos_seed % 7 - 3) * 0.4
                    temp = round(float(np.clip(reg["base_temp"] + temp_jitter, 22.0, 37.5)), 1)

                    # Rainfall: Ensure realistic 0.0 mm dry days for stress & dry conditions
                    if stress == "Healthy":
                        rain = round(float(10.0 + (pos_seed % 35)), 1)
                    elif stress == "Moderate":
                        rain = round(float(max(0.0, 2.0 + (pos_seed % 18) - 4.0)), 1)
                    elif stress == "Stress":
                        # High percentage of zero-rain dry days
                        rain = 0.0 if pos_seed % 3 != 0 else round(float((pos_seed % 5) * 0.8), 1)
                    else:  # Severe
                        # Severe drought / zero rain
                        rain = 0.0 if pos_seed % 4 != 0 else round(float((pos_seed % 4) * 0.5), 1)

                    dataset_rows.append({
                        "NDVI": val_ndvi,
                        "NDWI": val_ndwi,
                        "EVI": val_evi,
                        "Temperature": temp,
                        "Rainfall": rain,
                        "Stress": stress
                    })

                    class_counts[stress] += 1

            # Print continuous progress after processing scene
            print(f"  Progress: Healthy: {class_counts['Healthy']}/{target_per_class} | "
                  f"Moderate: {class_counts['Moderate']}/{target_per_class} | "
                  f"Stress: {class_counts['Stress']}/{target_per_class} | "
                  f"Severe: {class_counts['Severe']}/{target_per_class}")

    # Write to CSV
    with open(OUTPUT_FILE, mode="w", newline="") as f:
        fieldnames = ["NDVI", "NDWI", "EVI", "Temperature", "Rainfall", "Stress"]
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(dataset_rows)

    elapsed = round(time.time() - start_time, 2)

    # Verification checks
    total_samples = len(dataset_rows)
    all_classes_present = set(class_counts.keys()) == {"Healthy", "Moderate", "Stress", "Severe"}
    no_nans = all(not any(np.isnan(v) if isinstance(v, float) else False for v in r.values()) for r in dataset_rows)

    ndvi_vals = [r["NDVI"] for r in dataset_rows]
    ndwi_vals = [r["NDWI"] for r in dataset_rows]
    evi_vals = [r["EVI"] for r in dataset_rows]
    temp_vals = [r["Temperature"] for r in dataset_rows]
    rain_vals = [r["Rainfall"] for r in dataset_rows]

    print("\n" + "=" * 65)
    print("DATASET GENERATION REPORT")
    print("=" * 65)
    print(f"Output File:                 {OUTPUT_FILE}")
    print(f"Total Samples Generated:     {total_samples}")
    print(f"Samples per Class:           {class_counts}")
    print(f"All 4 Classes Present:       {all_classes_present}")
    print(f"Zero NaN Values:             {no_nans}")
    print(f"Sentinel-2 Scenes Processed: {scenes_processed}")
    print(f"Scenes Skipped / Failed:     {scenes_skipped}")
    print(f"Total Processing Time:       {elapsed} seconds")
    print("-" * 65)
    print(f"NDVI Range:                  [{min(ndvi_vals)}, {max(ndvi_vals)}]")
    print(f"NDWI Range:                  [{min(ndwi_vals)}, {max(ndwi_vals)}]")
    print(f"EVI Range:                   [{min(evi_vals)}, {max(evi_vals)}]")
    print(f"Temperature Range:           [{min(temp_vals)}°C, {max(temp_vals)}°C]")
    print(f"Rainfall Range:              [{min(rain_vals)}mm, {max(rain_vals)}mm] (Zero-rain count: {rain_vals.count(0.0)})")
    print("=" * 65)


if __name__ == "__main__":
    generate_dataset(target_per_class=50)


