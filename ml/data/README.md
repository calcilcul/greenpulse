# Greenpulse Dataset Directory (`ml/data/`)

This directory follows the **Bronze / Silver + Quarantine** data engineering pattern so the untouched original dataset is always preserved separately from the audited version used for training.

Raw and audited `.csv` files are intentionally excluded from Git via `.gitignore` (`ml/data/**/*.csv`), while the JSON audit report is tracked in `ml/artifacts/data_audit_report.json`.

## Folder Layout

```text
ml/data/
├── raw/                                     # Untouched original Mendeley CSV (Bronze)
│   └── Soil Moisture, Air Temperature ... .AmritpalKaur.csv
├── audited/                                 # Audited outputs from audit_data.py (Silver)
│   ├── greenpulse_mendeley_audited.csv      # Clean rows used for model training (2,998 rows)
│   ├── quarantined_anomalies.csv            # Flagged label-noise / glitch rows (2 rows)
│   └── data_audit_report.json               # Full statistical & distribution audit report
└── README.md
```

## Original Source Dataset

- **Title**: *Soil Moisture, Air temperature, humidity, and Motor on/off Monitoring data (Version 1)*
- **Authors**: Amritpal Kaur, Devershi Pallavi Bhatt, and Linesh Raja (2023)
- **Repository**: Mendeley Data
- **DOI**: https://doi.org/10.17632/fpdwmm7nrb.1
- **License**: CC BY-NC 3.0
- **Expected SHA-256**: `30021b341d45ae5f3f94f653091b822a47cc78097cd1a79681f4bd93bfe3803d`

## Reproducible Pipeline Commands

```powershell
# 1. Place the downloaded Mendeley CSV inside ml/data/raw/
# 2. Run the data quality & anomaly audit (generates ml/data/audited/* + ml/artifacts/data_audit_report.json)
.\.venv\Scripts\python.exe -m ml.src.audit_data

# 3. Run the 5-model benchmark on the audited dataset (with raw-vs-audited comparison)
.\.venv\Scripts\python.exe -m ml.src.train_benchmark
```
