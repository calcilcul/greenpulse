"""Bidirectional soil moisture calibration helpers (0-100% <-> raw sensor scale)."""

from __future__ import annotations

import math


def pct_to_raw(pct: float, dry_value: float, wet_value: float) -> float:
    """Map percentage (0-100%) to raw sensor scale.

    Supports both polarities:
    - wet_value > dry_value (Mendeley dataset convention)
    - dry_value > wet_value (inverted ESP32 capacitive ADC convention)
    """
    if math.isclose(dry_value, wet_value):
        raise ValueError("dry_soil_value and wet_soil_value must not be equal.")
    clamped = max(0.0, min(100.0, float(pct)))
    return float(dry_value) + (clamped / 100.0) * (float(wet_value) - float(dry_value))


def raw_to_pct(raw: float, dry_value: float, wet_value: float) -> float:
    """Map raw sensor reading to clamped percentage (0-100%)."""
    if math.isclose(dry_value, wet_value):
        raise ValueError("dry_soil_value and wet_soil_value must not be equal.")
    pct = ((float(raw) - float(dry_value)) / (float(wet_value) - float(dry_value))) * 100.0
    return max(0.0, min(100.0, pct))
