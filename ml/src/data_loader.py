"""Dataset discovery, integrity hashing, validation, and EDA statistics."""

from __future__ import annotations

import hashlib
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

FEATURE_COLS: list[str] = ["Soil Moisture", "Temperature", "Air Humidity"]
TARGET_COL: str = "Pump Data"
EXPECTED_SHA256: str = "30021b341d45ae5f3f94f653091b822a47cc78097cd1a79681f4bd93bfe3803d"

DEFAULT_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DEFAULT_RAW_DIR = DEFAULT_DATA_DIR / "raw"
DEFAULT_AUDITED_DIR = DEFAULT_DATA_DIR / "audited"
AUDITED_FILENAME = "greenpulse_mendeley_audited.csv"


def find_dataset_path(data_dir: Path = DEFAULT_DATA_DIR) -> Path:
    """Locate the raw Mendeley dataset CSV (prefers ml/data/raw/, falls back to ml/data/)."""
    search_dirs = [data_dir / "raw", data_dir]
    preferred_names = [
        "greenpulse_mendeley.csv",
        "Soil Moisture, Air Temperature and humidity, and Water Motor onoff Monitor data.AmritpalKaur.csv",
    ]
    for directory in search_dirs:
        if not directory.is_dir():
            continue
        for name in preferred_names:
            candidate = directory / name
            if candidate.is_file():
                return candidate
        candidates = sorted(
            p
            for p in directory.glob("*.csv")
            if p.name not in {AUDITED_FILENAME, "quarantined_anomalies.csv"}
        )
        if candidates:
            return candidates[0]

    raise FileNotFoundError(
        f"No raw CSV dataset found in {data_dir / 'raw'} or {data_dir}. "
        "Download the Mendeley dataset (DOI 10.17632/fpdwmm7nrb.1) and place it in ml/data/raw/."
    )


def find_audited_dataset_path(audited_dir: Path = DEFAULT_AUDITED_DIR) -> Path | None:
    """Return path to the audited dataset CSV if it exists."""
    candidate = audited_dir / AUDITED_FILENAME
    return candidate if candidate.is_file() else None


def compute_sha256(path: Path) -> str:
    """Compute SHA-256 hex digest for dataset provenance verification."""
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(8192), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _estimate_moisture_boundary(df: pd.DataFrame) -> dict[str, Any]:
    """Estimate the empirical Soil Moisture threshold separating Pump ON vs OFF."""
    on_vals = df.loc[df[TARGET_COL] == 1, "Soil Moisture"]
    off_vals = df.loc[df[TARGET_COL] == 0, "Soil Moisture"]
    return {
        "pump_on_mean": round(float(on_vals.mean()), 4),
        "pump_on_p99": round(float(np.percentile(on_vals, 99)), 4),
        "pump_on_max": round(float(on_vals.max()), 4),
        "pump_off_mean": round(float(off_vals.mean()), 4),
        "pump_off_p01": round(float(np.percentile(off_vals, 1)), 4),
        "pump_off_min": round(float(off_vals.min()), 4),
        "estimated_midpoint_threshold": round(float((on_vals.max() + off_vals.min()) / 2.0), 2),
        "robust_midpoint_threshold": round(
            float((np.percentile(on_vals, 99) + np.percentile(off_vals, 1)) / 2.0), 2
        ),
        "overlap_count": int(
            ((df["Soil Moisture"] >= off_vals.min()) & (df["Soil Moisture"] <= on_vals.max())).sum()
        ),
    }


def load_and_validate_dataset(csv_path: Path | None = None) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Load, validate schema/quality, and compute summary diagnostics."""
    path = csv_path or find_dataset_path()
    if not path.is_file():
        raise FileNotFoundError(f"Dataset file not found: {path}")

    sha256 = compute_sha256(path)
    df = pd.read_csv(path)
    df.columns = [str(col).strip() for col in df.columns]

    required_cols = FEATURE_COLS + [TARGET_COL]
    missing_cols = [col for col in required_cols if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Dataset is missing required columns: {missing_cols}")

    df = df[required_cols].copy()

    null_counts = {col: int(df[col].isna().sum()) for col in required_cols}
    if any(count > 0 for count in null_counts.values()):
        raise ValueError(f"Dataset contains missing values: {null_counts}")

    for col in FEATURE_COLS:
        if not pd.api.types.is_numeric_dtype(df[col]):
            df[col] = pd.to_numeric(df[col], errors="raise")
        df[col] = df[col].astype(float)

    df[TARGET_COL] = pd.to_numeric(df[TARGET_COL], errors="raise").astype(int)
    unique_targets = sorted(int(v) for v in df[TARGET_COL].unique())
    if unique_targets != [0, 1]:
        raise ValueError(f"Expected binary target [0, 1], got {unique_targets}")

    class_counts = df[TARGET_COL].value_counts().sort_index()
    quantiles: dict[str, dict[str, float]] = {}
    for col in FEATURE_COLS:
        series = df[col]
        quantiles[col] = {
            "min": round(float(series.min()), 4),
            "p01": round(float(np.percentile(series, 1)), 4),
            "p05": round(float(np.percentile(series, 5)), 4),
            "median": round(float(series.median()), 4),
            "mean": round(float(series.mean()), 4),
            "std": round(float(series.std(ddof=1)), 4),
            "p95": round(float(np.percentile(series, 95)), 4),
            "p99": round(float(np.percentile(series, 99)), 4),
            "max": round(float(series.max()), 4),
        }

    pearson_corr = {
        col: round(float(df[col].corr(df[TARGET_COL], method="pearson")), 4)
        for col in FEATURE_COLS
    }
    spearman_corr = {
        col: round(float(df[col].corr(df[TARGET_COL], method="spearman")), 4)
        for col in FEATURE_COLS
    }

    duplicate_rows = int(df.duplicated().sum())
    boundary = _estimate_moisture_boundary(df)

    soil_corr = pearson_corr["Soil Moisture"]
    polarity = "lower_is_drier" if soil_corr < 0 else "higher_is_drier"

    soil_p01 = quantiles["Soil Moisture"]["p01"]
    soil_p99 = quantiles["Soil Moisture"]["p99"]
    if polarity == "lower_is_drier":
        dry_anchor = float(round(soil_p01 / 10.0) * 10.0)
        wet_anchor = float(round(soil_p99 / 10.0) * 10.0)
    else:
        dry_anchor = float(round(soil_p99 / 10.0) * 10.0)
        wet_anchor = float(round(soil_p01 / 10.0) * 10.0)

    info: dict[str, Any] = {
        "filename": path.name,
        "sha256": sha256,
        "sha256_matches_expected": sha256 == EXPECTED_SHA256,
        "row_count": int(len(df)),
        "duplicate_rows": duplicate_rows,
        "missing_values": null_counts,
        "class_distribution": {
            "0_healthy_off": int(class_counts.get(0, 0)),
            "1_needs_water_on": int(class_counts.get(1, 0)),
            "positive_rate": round(float(df[TARGET_COL].mean()), 4),
        },
        "feature_stats": quantiles,
        "correlations_with_target": {
            "pearson": pearson_corr,
            "spearman": spearman_corr,
        },
        "soil_moisture_polarity": polarity,
        "soil_moisture_boundary": boundary,
        "recommended_calibration": {
            "dry_soil_value": dry_anchor,
            "wet_soil_value": wet_anchor,
            "note": (
                "Derived from dataset 1st/99th percentiles rounded to nearest 10 "
                f"({polarity}: lower raw value indicates drier soil)."
                if polarity == "lower_is_drier"
                else f"Derived from dataset 1st/99th percentiles ({polarity})."
            ),
        },
    }
    return df, info
