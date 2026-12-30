"""Agronomic Vapor Pressure Deficit (VPD) calculator using the Tetens equation."""

from __future__ import annotations

import math
from typing import Any


def calculate_vpd(temperature_c: float, air_humidity_pct: float) -> dict[str, Any]:
    """Calculate VPD (kPa), stress status, and actionable plant guidance."""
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
        guidance = "Healthy transpiration range for most indoor medium-moisture plants."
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
