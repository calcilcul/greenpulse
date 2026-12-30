"""True Hybrid ML Inference Service (Calibration + ML + VPD + Guardrail + Attribution)."""

from __future__ import annotations

import json
import math
from functools import lru_cache
from typing import Any

import joblib
import pandas as pd

from app.core.config import Settings, get_settings
from app.services.calibration import pct_to_raw, raw_to_pct
from app.services.vpd import calculate_vpd

FALLBACK_THRESHOLDS: dict[str, float] = {
    "conservative": 0.35,
    "balanced": 0.50,
    "aggressive": 0.65,
}


class HybridMLService:
    """Loads versioned scikit-learn artifacts once and executes hybrid plant decisions."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.model = None
        self.metadata: dict[str, Any] | None = None
        self._load()

    def _load(self) -> None:
        if self.settings.metadata_path.is_file():
            self.metadata = json.loads(self.settings.metadata_path.read_text(encoding="utf-8"))
        if self.settings.model_path.is_file():
            self.model = joblib.load(self.settings.model_path)

    @property
    def is_loaded(self) -> bool:
        return self.model is not None and self.metadata is not None

    @property
    def model_version(self) -> str | None:
        return self.metadata.get("model_version") if self.metadata else None

    @property
    def algorithm(self) -> str | None:
        return self.metadata.get("algorithm") if self.metadata else None

    @property
    def feature_order(self) -> list[str]:
        if self.metadata and "feature_order" in self.metadata:
            return list(self.metadata["feature_order"])
        return ["Soil Moisture", "Temperature", "Air Humidity"]

    def get_threshold(self, decision_sensitivity: str) -> float:
        thresholds = (
            self.metadata.get("default_thresholds", FALLBACK_THRESHOLDS)
            if self.metadata
            else FALLBACK_THRESHOLDS
        )
        return float(thresholds.get(decision_sensitivity, FALLBACK_THRESHOLDS["balanced"]))

    def _compute_feature_contributions(
        self, feature_values: dict[str, float]
    ) -> list[dict[str, Any]]:
        if not self.metadata:
            return []

        interp = self.metadata.get("interpretability", {})
        interp_type = interp.get("type")
        contributions: list[dict[str, Any]] = []

        if interp_type == "linear_log_odds":
            means = interp.get("scaler_mean", {})
            scales = interp.get("scaler_scale", {})
            coefs = interp.get("coefficients", {})
            for col in self.feature_order:
                mean = float(means.get(col, 0.0))
                scale = float(scales.get(col, 1.0)) or 1.0
                coef = float(coefs.get(col, 0.0))
                z_score = (feature_values[col] - mean) / scale
                impact = z_score * coef
                contributions.append(
                    {
                        "feature": col,
                        "impact": round(impact, 4),
                        "direction": "increases_need" if impact >= 0 else "reduces_need",
                    }
                )
        else:
            importances = interp.get("feature_importances", {})
            medians = interp.get("training_medians", {})
            stds = interp.get("training_stds", {})
            for col in self.feature_order:
                imp = float(importances.get(col, 0.0))
                med = float(medians.get(col, 0.0))
                std = float(stds.get(col, 1.0)) or 1.0
                z_score = (feature_values[col] - med) / std
                signed = imp * (-z_score if col == "Soil Moisture" else z_score)
                contributions.append(
                    {
                        "feature": col,
                        "impact": round(signed, 4),
                        "direction": "increases_need" if signed >= 0 else "reduces_need",
                    }
                )

        contributions.sort(key=lambda item: abs(item["impact"]), reverse=True)
        return contributions

    def evaluate(
        self,
        *,
        soil_moisture_pct: float | None,
        soil_moisture_raw: float | None,
        temperature_c: float,
        air_humidity_pct: float,
        dry_soil_value: float,
        wet_soil_value: float,
        decision_sensitivity: str = "balanced",
        min_soil_moisture: float | None = None,
    ) -> dict[str, Any]:
        """Run full hybrid inference pipeline matching docs/ml-spec.md."""
        if not self.is_loaded:
            raise RuntimeError("ML model artifacts are not loaded on the server.")

        if soil_moisture_pct is None and soil_moisture_raw is None:
            raise ValueError("Provide either soil_moisture_pct or soil_moisture_raw.")

        # 1. Bidirectional calibration mapping (0-100% <-> raw sensor scale)
        if soil_moisture_pct is not None:
            moisture_pct = max(0.0, min(100.0, float(soil_moisture_pct)))
            moisture_raw = pct_to_raw(moisture_pct, dry_soil_value, wet_soil_value)
        else:
            moisture_raw = float(soil_moisture_raw)  # type: ignore[arg-type]
            moisture_pct = raw_to_pct(moisture_raw, dry_soil_value, wet_soil_value)

        # 2. Construct strictly ordered feature vector matching model_metadata.json
        feature_values: dict[str, float] = {
            "Soil Moisture": moisture_raw,
            "Temperature": float(temperature_c),
            "Air Humidity": float(air_humidity_pct),
        }
        X_df = pd.DataFrame([{col: feature_values[col] for col in self.feature_order}])[
            self.feature_order
        ]

        # 3. ML probability inference (finite & clamped [0, 1])
        raw_prob = float(self.model.predict_proba(X_df)[0, 1])  # type: ignore[union-attr]
        if not math.isfinite(raw_prob):
            raw_prob = 0.5
        ml_probability = max(0.0, min(1.0, raw_prob))

        # 4. Agronomic VPD context
        agronomic = calculate_vpd(temperature_c, air_humidity_pct)

        # 5. Decision Sensitivity threshold comparison
        threshold = self.get_threshold(decision_sensitivity)
        ml_need_water = ml_probability >= threshold

        # 6. Per-plant Emergency Guardrail (transparently labeled, never hides ML probability)
        guardrail_triggered = (
            min_soil_moisture is not None and moisture_pct < float(min_soil_moisture)
        )
        need_water = True if guardrail_triggered else ml_need_water
        decision_source = "emergency_guardrail" if guardrail_triggered else "ml_model"

        # 7. Feature contribution attribution
        contributions = self._compute_feature_contributions(feature_values)

        return {
            "input": {
                "soil_moisture_pct": round(moisture_pct, 2),
                "soil_moisture_raw": round(moisture_raw, 2),
                "temperature_c": round(float(temperature_c), 2),
                "air_humidity_pct": round(float(air_humidity_pct), 2),
            },
            "prediction": {
                "need_water": need_water,
                "status_label": "Needs Watering" if need_water else "Healthy",
                "ml_probability": round(ml_probability, 4),
                "decision_threshold": round(threshold, 2),
                "decision_source": decision_source,
                "guardrail_triggered": guardrail_triggered,
                "guardrail_min_moisture": (
                    round(float(min_soil_moisture), 2) if min_soil_moisture is not None else None
                ),
            },
            "agronomic": agronomic,
            "feature_contributions": contributions,
        }


@lru_cache(maxsize=1)
def get_inference_service() -> HybridMLService:
    """Cached HybridMLService singleton loaded once at startup."""
    return HybridMLService(get_settings())
