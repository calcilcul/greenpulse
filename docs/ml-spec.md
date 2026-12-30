# Machine Learning & Agronomic Hybrid Specification — Greenpulse v2

> **Goal**: Replace the fragile semester 3 Colab prototype with a reproducible, honestly evaluated, scale-calibrated, and explainable **True Hybrid Decision Engine**.  
> **Status**: Phase 0 — Planning & Blueprint

---

## 1. Dataset Profile

- **Source**: Mendeley Data — *Kaur, A., Bhatt, D. P., & Raja, L. (2023). Soil moisture, air temperature, humidity, and motor on/off monitoring data (Version 1)*.
- **File**: `greenpulse_mendeley.csv` (stored locally in `ml/data/`; reproducible validation script included).
- **Shape**: `3,000` rows × `4` columns (0 missing values reported in original dataset check).

| Column | Type | Role | Meaning |
| :--- | :--- | :--- | :--- |
| `Soil Moisture` | `float64` | Feature (`X[0]`) | Raw capacitive soil sensor reading (higher = wetter, lower = drier; approx. 400–850+ range in sample) |
| `Temperature` | `float64` | Feature (`X[1]`) | Ambient / soil-adjacent temperature in °C |
| `Air Humidity` | `float64` | Feature (`X[2]`) | Relative air humidity in % |
| `Pump Data` | `int64` | Target (`y`) | Binary label: `0` = Pump OFF (*Healthy*), `1` = Pump ON (*Needs Watering*) |

- **Class Balance**: `Pump Data = 1`: **1,569** (52.3%) | `Pump Data = 0`: **1,431** (47.7%) — well balanced.

---

## 2. Critical Findings from the Semester 3 Colab Prototype

Inspection of the original 15 Colab screenshots revealed key engineering insights that we will document honestly in our GitHub README:

1. **Already High Linear Accuracy, Extreme Feature Imbalance**:
   - The original `StandardScaler + LogisticRegression` pipeline achieved **99.83% test accuracy** (`CM = [[286, 0], [1, 313]]`) and **99.71% ± 0.16%** 5-fold CV balanced accuracy.
   - **However**, the learned coefficients were:
     - `Soil Moisture`: **`-9.8747`** (strongly dominant; lower value = drier = Pump ON)
     - `Temperature`: **`+0.0012`** (virtually ignored)
     - `Air Humidity`: **`-0.0155`** (virtually ignored)
   - *Implication*: The Mendeley dataset's pump label appears almost deterministically triggered by a single raw `Soil Moisture` cutoff (~670). Chasing "99.9% accuracy" alone would be misleading; a strong portfolio project **diagnoses this dataset limitation** and adds agronomic reasoning for real-world usefulness.
2. **Feature Order Bug in Backend**:
   - Colab trained on `["Soil Moisture", "Temperature", "Air Humidity"]`.
   - Semester 3 `main.py` passed `[soil_temperature, soil_moisture, air_humidity]`, silently swapping features 0 and 1.
3. **Sensor Scale Mismatch**:
   - The notebook's own test cell used `soil_moisture=650` (raw sensor scale), yet the saved backend snippet tested `Soil Moisture: 35` (percentage scale) — far outside the training distribution.
4. **Hardcoded Override Masked the AI**:
   - `main.py` forced `if data.soil_moisture < 35: need_water = 1 else: need_water = 0`, preventing the ML model from ever changing the final binary decision.

---

## 3. Reproducible Benchmark Experiment (`ml/src/`)

To replace the single-model Colab run, Phase 1 builds a local Python pipeline (plus a Colab-compatible `.ipynb`) with `random_state=42` and **Stratified 5-Fold Cross-Validation** comparing **5 algorithms**:

1. **Logistic Regression** (`StandardScaler` + `LogisticRegression`) — interpretable linear baseline
2. **Decision Tree** (`DecisionTreeClassifier`, tuned `max_depth`) — captures threshold splits cleanly
3. **Random Forest** (`RandomForestClassifier`) — ensemble tree baseline
4. **Support Vector Machine** (`StandardScaler` + `SVC(probability=True, kernel="rbf")`) — smooth non-linear boundary
5. **Gradient Boosting** (`GradientBoostingClassifier`) — strong tabular boosting benchmark

### Evaluation Metrics Recorded (Per Model)
- **Accuracy** & **Balanced Accuracy**
- **Precision**, **Recall**, and **F1-Score** (macro & class 1)
- **ROC-AUC** (threshold-independent separability)
- **Brier Score** (probability calibration quality — crucial because `Decision Sensitivity` uses probabilities!)
- **Inference Latency** (ms for single-sample prediction)
- **Confusion Matrix** PNG exported for README documentation

### Selection Criteria
We do **not** pick a complex model for an insignificant 0.03% bump. The winning model is selected balancing **CV Balanced Accuracy + ROC-AUC + low Brier Score (well-calibrated probabilities) + interpretability + compact artifact size**. If Logistic Regression remains tied at the top with superior calibration and transparency, we keep it — and back the choice with rigorous experimental evidence!

---

## 4. Artifact Contract (`ml/artifacts/`)

The training script exports **two coupled files**:
1. `greenpulse_model.joblib` — fitted scikit-learn `Pipeline` (preprocessing + classifier).
2. `model_metadata.json` — single source of truth read by FastAPI at startup:

```json
{
  "model_version": "2.0.0",
  "algorithm": "LogisticRegression",
  "feature_order": ["Soil Moisture", "Temperature", "Air Humidity"],
  "target_column": "Pump Data",
  "dataset_stats": {
    "row_count": 3000,
    "soil_moisture_min": 0.0,
    "soil_moisture_max": 1000.0,
    "recommended_dry_calibration": 200.0,
    "recommended_wet_calibration": 900.0
  },
  "default_thresholds": {
    "conservative": 0.35,
    "balanced": 0.50,
    "aggressive": 0.65
  },
  "metrics": {
    "cv_balanced_accuracy_mean": 0.0,
    "cv_roc_auc_mean": 0.0,
    "test_f1": 0.0,
    "test_brier_score": 0.0
  },
  "feature_weights": {}
}
```
*(Exact dataset percentiles and benchmark metrics are populated automatically in Phase 1.)*

---

## 5. Calibration Mapping (`0–100%` ↔ Raw Sensor Scale)

Because household users think in percentages (`0%` = bone dry, `100%` = saturated) while the sensor/dataset uses raw numeric values, `user_settings` stores two calibration anchors:
- `dry_soil_value`: raw sensor reading corresponding to **0%** moisture.
- `wet_soil_value`: raw sensor reading corresponding to **100%** moisture.

*(Supports both capacitive sensor conventions — whether `wet > dry` as in this Mendeley dataset, or inverted ADC `dry > wet` as in many raw ESP32 capacitive probes!)*

```text
pct_to_raw(pct, dry, wet) = dry + (pct / 100.0) * (wet - dry)
raw_to_pct(raw, dry, wet) = clamp(((raw - dry) / (wet - dry)) * 100.0, 0.0, 100.0)
```

---

## 6. Agronomic Enrichment: Vapor Pressure Deficit (VPD)

Because `Temperature` and `Air Humidity` carry near-zero weight in the Mendeley dataset, we explicitly compute **VPD (kPa)** using the Tetens equation to provide real horticultural insight on evaporative stress:

```text
SVP (kPa) = 0.61078 * exp((17.27 * T) / (T + 237.3))
VPD (kPa) = SVP * (1 - RH / 100.0)
```

Where `T` is temperature (°C) and `RH` is air humidity (%).

| VPD Range (kPa) | Stress Level | Plain-English Guidance |
| :--- | :--- | :--- |
| `< 0.4` | `Low` | Low evaporation; soil dries slowly — be careful not to overwater. |
| `0.4 – 1.2` | `Optimal` | Healthy transpiration range for most indoor potted plants. |
| `> 1.2` | `High` | Warm/dry air speeds up water loss — monitor soil moisture closely. |

---

## 7. True Hybrid Decision Engine Flow

```mermaid
flowchart TD
    IN["Input Reading\n(moisture_pct OR moisture_raw, temp_c, humidity_pct)"] --> CAL["1. Calibration Layer\nCompute both soil_moisture_pct & soil_moisture_raw\nusing user_settings (dry, wet)"]
    CAL --> FEAT["2. Strict Feature Vector\nOrder locked to metadata.feature_order"]
    FEAT --> ML["3. ML Inference\nml_probability = pipeline.predict_proba(X)[0][1]"]
    ML --> VPD["4. Agronomic Context\nCalculate VPD (kPa) + stress label"]
    VPD --> SENS["5. Decision Sensitivity Check\nml_need_water = ml_probability >= threshold"]
    SENS --> GUARD{"6. Emergency Guardrail\nsoil_moisture_pct < plant.min_soil_moisture?"}
    GUARD -->|"Yes"| OVER["need_water = true\ndecision_source = 'emergency_guardrail'"]
    GUARD -->|"No"| MLRES["need_water = ml_need_water\ndecision_source = 'ml_model'"]
    OVER --> EXP["7. Build Explanation\nFeature contributions + VPD note"]
    MLRES --> EXP
```

### Feature Contributions (Interpretability)
- For linear models (`LogisticRegression`), each feature's standardized log-odds contribution is computed directly as `z_i * coef_i` (`z_i = (x_i - mean_i) / scale_i`) and normalized into readable directional impact (`increases need` vs `reduces need`).
- For tree/non-linear models (if selected), permutation/model feature importance + standardized delta from training median provide equivalent attribution.
- Note: VPD is surfaced as a transparent agronomic context badge rather than silently overriding the ML score.
