# Machine Learning & Agronomic Hybrid Specification — Greenpulse v2

> **Goal**: Replace the fragile semester 3 Colab prototype with a reproducible, honestly evaluated, scale-calibrated, and explainable **True Hybrid Decision Engine**.  
> **Status**: Phase 1 — Completed (Reproducible benchmark executed & versioned artifacts exported)

---

## 1. Dataset Profile

- **Source**: Mendeley Data — *Kaur, A., Bhatt, D. P., & Raja, L. (2023). Soil moisture, air temperature, humidity, and motor on/off monitoring data (Version 1)*.
- **File**: `greenpulse_mendeley.csv` (stored locally in `ml/data/`; reproducible validation script included).
- **Shape (Raw Bronze)**: `3,000` rows × `4` columns (0 missing values, 0 duplicate rows, SHA-256 verified: `30021b341d45ae5f3f94f653091b822a47cc78097cd1a79681f4bd93bfe3803d`).
- **Shape (Audited Silver)**: `2,998` rows (`2` severe label-noise rows quarantined separately — see Section 2.1).

| Column | Type | Role | Meaning | Range (p01 – p99 / min – max) |
| :--- | :--- | :--- | :--- | :--- |
| `Soil Moisture` | `float64` | Feature (`X[0]`) | Raw capacitive soil sensor reading (higher = wetter, lower = drier) | `323.04 – 979.40` (`314.51 – 984.83`) |
| `Temperature` | `float64` | Feature (`X[1]`) | Ambient / soil-adjacent temperature in °C | `18.22 – 38.84` (`18.00 – 38.99`) |
| `Air Humidity` | `float64` | Feature (`X[2]`) | Relative air humidity in % | `38.47 – 80.89` (`38.00 – 81.27`) |
| `Pump Data` | `int64` | Target (`y`) | Binary label: `0` = Pump OFF (*Healthy*), `1` = Pump ON (*Needs Watering*) | `{0, 1}` |

- **Class Balance (Audited)**: `Pump Data = 1`: **1,569** (52.33%) | `Pump Data = 0`: **1,429** (47.67%) — well balanced.
- **Pearson Correlation with `Pump Data` (Audited)**: `Soil Moisture = -0.8562`, `Temperature = +0.0054`, `Air Humidity = +0.0013`.
- **Empirical VPD Profile (Audited)**: `min = 0.40 kPa`, `median = 1.52 kPa`, `max = 4.19 kPa` (`High`: 2,015 rows, `Optimal`: 982 rows, `Low`: 1 row).
- **Recommended Default Calibration Anchors** (`p01` / `p99` rounded to nearest 10): **`dry_soil_value = 320.0`** (0% moisture), **`wet_soil_value = 980.0`** (100% moisture).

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

### 2.1 Data Quality & Statistical Audit (Bronze `raw/` vs Silver `audited/`)

To follow reproducible data engineering practices without altering the untouched original source file, `ml/src/audit_data.py` separates the dataset into:
- `ml/data/raw/` (**Bronze**): Original Mendeley CSV (`3,000` rows, never modified).
- `ml/data/audited/` (**Silver + Quarantine**):
  - `greenpulse_mendeley_audited.csv` (**2,998** clean rows used for training).
  - `quarantined_anomalies.csv` (**2** quarantined label-noise / sensor-glitch rows — kept for transparency instead of silently dropped).
  - `data_audit_report.json` (tracked copy in `ml/artifacts/data_audit_report.json`).

**Quarantined Anomalies (Rule: `Pump OFF` with `Soil Moisture < p01_off - 100` = `586.84`)**

| Original Row Index | Soil Moisture | Temperature (°C) | Air Humidity (%) | Pump Data | Reason |
| :---: | :---: | :---: | :---: | :---: | :--- |
| `30` | `395.4655` | `31.9954` | `77.4181` | `0` | Pump OFF despite very dry soil (`< 586.84`) |
| `33` | `462.1623` | `34.9085` | `44.3579` | `0` | Pump OFF despite very dry soil (`< 586.84`) |

**Distribution Shape Audit (Why Single-Threshold Dominance Happens)**

| Feature | Skewness | Excess Kurtosis | Theoretical Uniform Kurtosis | Class `0` Mean ± Std | Class `1` Mean ± Std |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `Soil Moisture` | `-0.0720` | `-1.1280` | `-1.20` | `830.56 ± 88.67` | `509.07 ± 105.12` |
| `Temperature` | `+0.0262` | `-1.1664` | `-1.20` | `28.44 ± 6.02` | `28.45 ± 6.02` |
| `Air Humidity` | `+0.0335` | `-1.1826` | `-1.20` | `59.37 ± 12.44` | `59.40 ± 12.42` |

**Impact of Quarantine**
- Class overlap zone collapsed from **`1,285` rows (raw)** → **`0` rows (audited)** (clean empirical midpoint at `681.99`, `Pump ON max = 681.69`, `Pump OFF min = 682.28`).
- `LogisticRegression` improved **CV Balanced Accuracy `0.9971 → 0.9984`** and reduced **Brier calibration error `0.0085 → 0.0075` (~12% reduction)**.
- The near-uniform kurtosis (`-1.13` to `-1.18`) and identical class means for `Temperature` and `Air Humidity` confirm the dataset is primarily a single-threshold soil moisture cutoff — directly validating Greenpulse v2's **VPD agronomic context** and **per-plant guardrails**.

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

### Phase 1 Benchmark Results (Audited Silver Dataset — Python 3.14.5, scikit-learn 1.10.0)

Stratified 5-Fold Cross-Validation (`n_train = 2,398`) + Held-Out Test Set (`n_test = 600`, `random_state = 42`, `data_stage = "audited"`):

| Model | CV Balanced Acc | Test F1 | Test ROC-AUC | Test Brier (↓ better) | Latency (ms) | Selected |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **LogisticRegression** | `0.9984 ± 0.0020` | `0.9984` | `1.0000` | `0.0075` | `0.939` | **Yes (`*`)** |
| DecisionTree (`max_depth=4`) | `1.0000 ± 0.0000` | `1.0000` | `1.0000` | `0.0000` | `0.656` | No |
| RandomForest (`n=200, depth=6`) | `1.0000 ± 0.0000` | `1.0000` | `1.0000` | `0.0011` | `54.092` | No |
| SVM (RBF, calibrated) | `0.9916 ± 0.0048` | `0.9936` | `0.9999` | `0.0048` | `2.050` | No |
| GradientBoosting | `1.0000 ± 0.0000` | `1.0000` | `1.0000` | `0.0000` | `0.944` | No |

#### Raw vs Audited Comparison (`LogisticRegression`)
| Dataset Stage | Rows | Overlap Rows | CV Balanced Acc | Test Accuracy | Test Brier (↓ better) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Raw (Bronze) | `3,000` | `1,285` | `0.9971` | `0.9983` | `0.0085` |
| **Audited (Silver)** | **`2,998`** | **`0`** | **`0.9984`** | **`0.9983`** | **`0.0075`** |

### Selection Rationale & Actual Model Weights (Audited)
- **Winner**: **`LogisticRegression`** (`greenpulse_model.joblib`, **1,738 bytes**).
- Within `0.005` of top CV balanced accuracy (`0.9984` vs `1.0000`), well-calibrated (`Brier = 0.0075`), low single-sample latency (`0.939 ms`), smooth probability curve (ideal for `Decision Sensitivity` thresholds), and exact linear log-odds feature attribution (`Soil Moisture = -10.8214`, `Temperature = +0.0234`, `Air Humidity = -0.0168`, `intercept = +1.1796`).
- Test confusion matrix: `[[286, 0], [1, 313]]` (0 false positives, 1 false negative on `n = 600`).
- **Diagnostic Plots & Audit Report**: `ml/artifacts/confusion_matrix.png`, `ml/artifacts/benchmark_comparison.png`, and `ml/artifacts/data_audit_report.json`.

### Selection Criteria
We do **not** pick a complex model for an insignificant 0.03%–0.16% bump. The winning model is selected balancing **CV Balanced Accuracy + ROC-AUC + low Brier Score (well-calibrated probabilities) + interpretability + compact artifact size**.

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
    "data_stage": "audited",
    "row_count": 2998,
    "soil_moisture_min": 314.511,
    "soil_moisture_max": 984.828,
    "recommended_dry_calibration": 320.0,
    "recommended_wet_calibration": 980.0
  },
  "default_thresholds": {
    "conservative": 0.35,
    "balanced": 0.50,
    "aggressive": 0.65
  },
  "metrics": {
    "cv_balanced_accuracy_mean": 0.998406,
    "cv_roc_auc_mean": 1.0,
    "test_f1": 0.998405,
    "test_brier_score": 0.007498
  },
  "interpretability": {
    "type": "linear_log_odds",
    "coefficients": {
      "Soil Moisture": -10.821407,
      "Temperature": 0.023449,
      "Air Humidity": -0.016815
    },
    "intercept": 1.179574
  }
}
```
*(Full live artifact exported to `ml/artifacts/model_metadata.json`.)*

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
