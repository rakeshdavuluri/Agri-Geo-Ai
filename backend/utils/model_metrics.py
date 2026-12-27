import os
import joblib
import pandas as pd
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "model_v2.joblib")
ENCODER_PATH = os.path.join(BASE_DIR, "label_encoder_v2.joblib")
DATA_PATH = os.path.join(BASE_DIR, "sentinel_training_data_v2.csv")

MODEL_INPUT_FEATURES = ["NDVI", "NDWI", "EVI", "Temperature", "Rainfall"]

FEATURE_DISPLAY_LABELS = {
    "NDVI": "NDVI (Canopy Density)",
    "NDWI": "NDWI (Moisture Index)",
    "EVI": "EVI (Enhanced Vegetation)",
    "Temperature": "Temperature (°C)",
    "Rainfall": "Rainfall (mm)",
}

_cached_metadata = None


def get_model_metadata():
    """
    Loads the trained XGBoost model, label encoder, and dataset (read-only) to
    compute exact feature_importances_ and train/test accuracy without retraining
    or modifying any model files.
    """
    global _cached_metadata
    if _cached_metadata is not None:
        return _cached_metadata

    model = joblib.load(MODEL_PATH)
    encoder = joblib.load(ENCODER_PATH)

    feature_names = [str(f) for f in getattr(model, "feature_names_in_", MODEL_INPUT_FEATURES)]
    importances = [float(v) for v in model.feature_importances_]

    feature_importance = [
        {
            "key": feat,
            "feature": FEATURE_DISPLAY_LABELS.get(feat, feat),
            "importance": round(imp * 100.0, 2),
        }
        for feat, imp in zip(feature_names, importances)
    ]

    evaluation = {
        "trainAccuracy": None,
        "testAccuracy": None,
        "trainSamples": 0,
        "testSamples": 0,
        "totalSamples": 0,
        "splitRatio": "80/20 stratified",
        "isSyntheticDataset": True,
        "datasetName": "sentinel_training_data_v2.csv",
        "evaluationLabel": "Threshold-generated dataset (real-world accuracy not established)",
        "accuracyNote": (
            "Evaluated on a held-out split of sentinel_training_data_v2.csv whose stress labels "
            "are generated from NDVI/NDWI/EVI thresholds (with independent synthetic rainfall); "
            "real-world field accuracy has not been established."
        ),
    }

    if os.path.exists(DATA_PATH):
        df = pd.read_csv(DATA_PATH)
        target_col = "Stress" if "Stress" in df.columns else "StressLevel"
        X = df[feature_names]
        y = encoder.transform(df[target_col])

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        train_acc = accuracy_score(y_train, model.predict(X_train))
        test_acc = accuracy_score(y_test, model.predict(X_test))

        evaluation.update({
            "trainAccuracy": round(float(train_acc) * 100.0, 2),
            "testAccuracy": round(float(test_acc) * 100.0, 2),
            "trainSamples": int(len(X_train)),
            "testSamples": int(len(X_test)),
            "totalSamples": int(len(df)),
        })

    _cached_metadata = {
        "modelName": "XGBoost Crop Stress Classification",
        "classes": [str(c) for c in encoder.classes_],
        "inputFeatures": feature_names,
        "featureImportance": feature_importance,
        "evaluation": evaluation,
    }
    return _cached_metadata
