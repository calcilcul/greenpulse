# Greenpulse Dataset Directory (`ml/data/`)

Raw CSV datasets are intentionally excluded from Git via `.gitignore` (`ml/data/*.csv`) to keep the repository lightweight and respect dataset redistribution licenses.

## Original Source Dataset

- **Title**: *Soil Moisture, Air temperature, humidity, and Motor on/off Monitoring data (Version 1)*
- **Authors**: Amritpal Kaur, Devershi Pallavi Bhatt, and Linesh Raja (2023)
- **Repository**: Mendeley Data
- **DOI**: https://doi.org/10.17632/fpdwmm7nrb.1
- **License**: CC BY-NC 3.0
- **Expected File**: `Soil Moisture, Air Temperature and humidity, and Water Motor onoff Monitor data.AmritpalKaur.csv` *(or renamed to `greenpulse_mendeley.csv`)*
- **Expected Size**: `116,065` bytes (`3,000` data rows + header)
- **Expected SHA-256**: `30021b341d45ae5f3f94f653091b822a47cc78097cd1a79681f4bd93bfe3803d`

## Columns

| Column | Unit / Scale | Role | Description |
| :--- | :--- | :--- | :--- |
| `Soil Moisture` | Raw capacitive reading | Feature `X[0]` | Higher value = wetter soil; lower value = drier soil |
| `Temperature` | °C | Feature `X[1]` | Ambient / sensor temperature |
| `Air Humidity` | % | Feature `X[2]` | Relative air humidity |
| `Pump Data` | `0` or `1` | Target `y` | `0` = Pump OFF (*Healthy*), `1` = Pump ON (*Needs Watering*) |

## How to Set Up Locally

1. Open https://data.mendeley.com/datasets/fpdwmm7nrb/1 in a browser *(Mendeley uses browser verification for direct file downloads)*.
2. Download the CSV file and place it in `ml/data/`.
3. Run the reproducible training & benchmark pipeline from the repository root:

```powershell
.\.venv\Scripts\python.exe -m ml.src.train_benchmark
```
