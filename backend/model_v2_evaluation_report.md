# XGBoost `model_v2.joblib` Evaluation Report

## 1. Artifacts & Configuration
- **Dataset:** `paddy/backend/sentinel_training_data_v2.csv` (`184` samples)
- **Model Artifact:** `paddy/backend/model_v2.joblib` (`XGBClassifier`, `n_estimators=100`, `max_depth=3`, `learning_rate=0.1`, `random_state=42`, `eval_metric="mlogloss"`)
- **Label Encoder Artifact:** `paddy/backend/label_encoder_v2.joblib` (classes: `['Healthy', 'Moderate', 'Severe', 'Stress']`)
- **Input Features (5):** `['NDVI', 'NDWI', 'EVI', 'Temperature', 'Rainfall']`
- **Target Column:** `'Stress'`
- **Train/Test Split:** Stratified `80/20` split (`random_state=42`) → **`147` training samples**, **`37` test samples**

## 2. Accuracy & Aggregate Scores
- **Training Accuracy:** `100.0%` (`147 / 147`)
- **Testing Accuracy:** `100.0%` (`37 / 37`)
- **Macro F1-Score:** `100.0%` (`1.0000`)
- **Weighted F1-Score:** `100.0%` (`1.0000`)

## 3. Confusion Matrix (Test Set, `n = 37`)
Rows = true class, columns = predicted class (`['Healthy', 'Moderate', 'Severe', 'Stress']`):

| True \ Predicted | Healthy | Moderate | Severe | Stress |
|---|---:|---:|---:|---:|
| **Healthy** | 7 | 0 | 0 | 0 |
| **Moderate** | 0 | 10 | 0 | 0 |
| **Severe** | 0 | 0 | 10 | 0 |
| **Stress** | 0 | 0 | 0 | 10 |

## 4. Per-Class Precision, Recall & F1-Score (Test Set)

| Class | Precision | Recall | F1-Score | Support |
|---|---:|---:|---:|---:|
| `Healthy` | `1.0000` | `1.0000` | `1.0000` | `7` |
| `Moderate` | `1.0000` | `1.0000` | `1.0000` | `10` |
| `Severe` | `1.0000` | `1.0000` | `1.0000` | `10` |
| `Stress` | `1.0000` | `1.0000` | `1.0000` | `10` |

## 5. Model Feature Importances (`model_v2.feature_importances_`)
- `NDVI`: **`95.78%`** (up from `93.98%`)
- `NDWI`: **`3.09%`** (was `2.99%`)
- `EVI`: **`0.81%`** (was `0.42%`)
- `Temperature`: **`0.32%`** (was `0.42%`)
- `Rainfall`: **`0.00%`** (down from `2.19%` after removing target-to-feature leakage)

## 6. Important Limitations
- **Threshold-generated labels:** Target labels in `sentinel_training_data_v2.csv` are still generated deterministically from `NDVI`, `NDWI`, and `EVI` thresholds (`assign_stress_label`).
- **Real-world accuracy not established:** Achieving `100%` accuracy on this held-out split demonstrates faithful recovery of the spectral threshold rules without rainfall leakage, **not** validated predictive accuracy on real-world field ground-truth observations.
