import os
import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from xgboost import XGBClassifier

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "sentinel_training_data.csv")
MODEL_PATH = os.path.join(BASE_DIR, "model.joblib")
ENCODER_PATH = os.path.join(BASE_DIR, "label_encoder.joblib")


def train_and_evaluate():
    print("=" * 70)
    print("AgriShield AI - XGBoost Crop Stress Classification Training Pipeline")
    print("=" * 70)

    # 1. Load dataset
    df = pd.read_csv(DATA_PATH)
    print(f"\nA. Dataset Summary:")
    print(f"  File location:         {DATA_PATH}")
    print(f"  Total rows:            {len(df)}")
    print(f"  Missing (NaN) values:  {df.isnull().sum().sum()}")

    # Determine target column
    target_col = "Stress" if "Stress" in df.columns else "StressLevel"
    feature_cols = ["NDVI", "NDWI", "EVI", "Temperature", "Rainfall"]

    print(f"  Feature columns ({len(feature_cols)}): {feature_cols}")
    print(f"  Target column:         '{target_col}'")

    # 2. Class distribution
    print(f"\nB. Class Distribution in Dataset:")
    class_counts = df[target_col].value_counts()
    for cls, count in class_counts.items():
        pct = (count / len(df)) * 100
        print(f"  - {cls:<10}: {count} samples ({pct:.1f}%)")

    X = df[feature_cols]
    y_raw = df[target_col]

    # 3. Label encoding
    encoder = LabelEncoder()
    y = encoder.fit_transform(y_raw)

    print(f"\nC. LabelEncoder Mapping:")
    for idx, class_name in enumerate(encoder.classes_):
        print(f"  [{idx}] -> '{class_name}'")

    # 4. Stratified Train-Test Split (80% train, 20% test)
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    print(f"\nD. Training / Test Split (Stratified 80/20):")
    print(f"  Training sample count: {len(X_train)} samples")
    print(f"  Test sample count:     {len(X_test)} samples")
    print("  Class representation in Train & Test sets:")
    train_counts = pd.Series(y_train).value_counts().sort_index()
    test_counts = pd.Series(y_test).value_counts().sort_index()
    for idx, cls in enumerate(encoder.classes_):
        print(f"    '{cls}': Train = {train_counts.get(idx, 0)}, Test = {test_counts.get(idx, 0)}")

    # 5. Initialize and train XGBClassifier on training data ONLY
    model = XGBClassifier(
        n_estimators=100,
        max_depth=3,
        learning_rate=0.1,
        random_state=42,
        eval_metric="mlogloss"
    )

    model.fit(X_train, y_train)

    # 6. Evaluation
    y_train_pred = model.predict(X_train)
    y_test_pred = model.predict(X_test)

    train_acc = accuracy_score(y_train, y_train_pred)
    test_acc = accuracy_score(y_test, y_test_pred)

    precision_macro = precision_score(y_test, y_test_pred, average="macro", zero_division=0)
    recall_macro = recall_score(y_test, y_test_pred, average="macro", zero_division=0)
    f1_macro = f1_score(y_test, y_test_pred, average="macro", zero_division=0)

    print(f"\nE. Training Accuracy: {train_acc * 100:.2f}%")
    print(f"F. Test Accuracy:     {test_acc * 100:.2f}%")
    print(f"   Macro Precision:   {precision_macro * 100:.2f}%")
    print(f"   Macro Recall:      {recall_macro * 100:.2f}%")
    print(f"   Macro F1-Score:    {f1_macro * 100:.2f}%")

    print(f"\nG. Complete Classification Report (Test Set):")
    print(classification_report(y_test, y_test_pred, target_names=encoder.classes_, digits=4))

    print(f"H. Confusion Matrix (Rows: True, Columns: Predicted):")
    cm = confusion_matrix(y_test, y_test_pred)
    cm_df = pd.DataFrame(cm, index=[f"True_{c}" for c in encoder.classes_], columns=[f"Pred_{c}" for c in encoder.classes_])
    print(cm_df)

    # 7. Healthy-class specific evaluation
    healthy_idx = list(encoder.classes_).index("Healthy")
    healthy_true = (y_test == healthy_idx)
    healthy_pred = (y_test_pred == healthy_idx)

    healthy_correct = int(np.sum(healthy_true & healthy_pred))
    healthy_total = int(np.sum(healthy_true))
    healthy_prec = precision_score(healthy_true, healthy_pred, zero_division=0)
    healthy_rec = recall_score(healthy_true, healthy_pred, zero_division=0)
    healthy_f1 = f1_score(healthy_true, healthy_pred, zero_division=0)

    print(f"\nI. Healthy-Class Specific Performance:")
    print(f"  Healthy Test Samples:          {healthy_total}")
    print(f"  Correctly Classified Samples:  {healthy_correct} / {healthy_total}")
    print(f"  Healthy Precision:             {healthy_prec * 100:.2f}%")
    print(f"  Healthy Recall:                {healthy_rec * 100:.2f}%")
    print(f"  Healthy F1-Score:              {healthy_f1 * 100:.2f}%")

    # 8. Overfitting check
    gap = (train_acc - test_acc) * 100
    print(f"\nJ. Overfitting Assessment:")
    print(f"  Train Accuracy: {train_acc * 100:.2f}% | Test Accuracy: {test_acc * 100:.2f}%")
    print(f"  Generalization Gap: {gap:.2f}%")
    if gap < 5.0:
        print("  Status: Low risk of overfitting (model generalizes well on held-out test set).")
    else:
        print("  Status: Moderate variance / gap detected.")

    # 9. Save artifacts
    joblib.dump(model, MODEL_PATH)
    joblib.dump(encoder, ENCODER_PATH)
    print(f"\nSaved Model to:         {MODEL_PATH}")
    print(f"Saved LabelEncoder to:  {ENCODER_PATH}")

    # 10. Verification with saved artifacts
    print("\n" + "=" * 70)
    print("K. Verification of Saved Artifacts on 4 Representative Test Cases")
    print("=" * 70)

    saved_model = joblib.load(MODEL_PATH)
    saved_encoder = joblib.load(ENCODER_PATH)

    test_cases = [
        {"name": "Healthy Case",  "inputs": [0.65,  0.22,  0.48, 28.0, 25.0]},
        {"name": "Moderate Case", "inputs": [0.48,  0.10,  0.40, 30.0, 10.0]},
        {"name": "Stress Case",   "inputs": [0.32, -0.02,  0.25, 34.0,  0.0]},
        {"name": "Severe Case",   "inputs": [0.12, -0.15,  0.10, 36.0,  0.0]}
    ]

    for tc in test_cases:
        feat_arr = np.array([tc["inputs"]])
        pred_idx = saved_model.predict(feat_arr)[0]
        pred_label = saved_encoder.inverse_transform([pred_idx])[0]
        probs = saved_model.predict_proba(feat_arr)[0]

        prob_breakdown = ", ".join([f"{cls}: {probs[i]*100:.2f}%" for i, cls in enumerate(saved_encoder.classes_)])
        highest_conf = round(float(np.max(probs)) * 100, 2)

        print(f"\n[{tc['name']}]")
        print(f"  Input Features [NDVI, NDWI, EVI, Temp, Rain]: {tc['inputs']}")
        print(f"  Predicted Class:                              '{pred_label}'")
        print(f"  Class Probabilities:                          {prob_breakdown}")
        print(f"  Confidence / Highest Probability:             {highest_conf}%")

    print("\n" + "=" * 70)


if __name__ == "__main__":
    train_and_evaluate()
