"""Pure-Python calibration and agronomic VPD helpers shared between ML and backend."""

from __future__ import annotations

import math
from typing import Any


def pct_to_raw(pct: float, dry_value: float, wet_value: float) -> float:
    """Map user-friendly soil moisture percentage (0-100%) to raw sensor scale.

    Supports both sensor polarities:
    - wet_value > dry_value (as in the Mendeley dataset)
    - dry_value > wet_value (as in inverted ESP32 capacitive ADC probes)
    """
    if math.isclose(dry_value, wet_value):
        raise ValueError("dry_value and wet_value must not be equal.")
    clamped = max(0.0, min(100.0, float(pct)))
    return float(dry_value) + (clamped / 100.0) * (float(wet_value) - float(dry_value))


def raw_to_pct(raw: float, dry_value: float, wet_value: float) -> float:
    """Map raw sensor reading to clamped soil moisture percentage (0-100%)."""
    if math.isclose(dry_value, wet_value):
        raise ValueError("dry_value and wet_value must not be equal.")
    pct = ((float(raw) - float(dry_value)) / (float(wet_value) - float(dry_value))) * 100.0
    return max(0.0, min(100.0, pct))


def calculate_vpd(temperature_c: float, air_humidity_pct: float) -> dict[str, Any]:
    """Compute Vapor Pressure Deficit (kPa) using the Tetens equation.

    SVP (kPa) = 0.61078 * exp((17.27 * T) / (T + 237.3))
    VPD (kPa) = SVP * (1 - RH / 100.0)
    """
    temp = float(temperature_c)
    rh = max(0.0, min(100.0, float(air_humidity_pct)))

    svp_kpa = 0.61078 * math.exp((17.27 * temp) / (temp + 237.3))
    vpd_kpa = max(0.0, svp_kpa * (1.0 - rh / 100.0))

    if vpd_kpa < 0.4:
        status = "Low"
        guidance = (
            "Low evaporative demand; soil dries slowly. "
            "Avoid overwatering when soil moisture is already adequate."
        )
    elif vpd_kpa <= 1.2:
        status = "Optimal"
        guidance = (
            "Healthy transpiration range for most indoor medium-moisture plants."
        )
    else:
        status = "High"
        guidance = (
            "Warm, dry air accelerates evaporation. "
            "Monitor soil moisture more closely between waterings."
        )

    return {
        "vpd_kpa": round(vpd_kpa, 2),
        "vpd_status": status,
        "vpd_guidance": guidance,
    }
