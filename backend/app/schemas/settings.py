"""User calibration and sensitivity settings schemas."""

from __future__ import annotations

import math
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

SensitivityPreset = Literal["conservative", "balanced", "aggressive"]


class SettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    dry_soil_value: float
    wet_soil_value: float
    decision_sensitivity: SensitivityPreset
    default_moisture_threshold: float
    updated_at: datetime


class SettingsUpdateRequest(BaseModel):
    dry_soil_value: float = Field(..., ge=-10000, le=10000)
    wet_soil_value: float = Field(..., ge=-10000, le=10000)
    decision_sensitivity: SensitivityPreset = "balanced"
    default_moisture_threshold: float = Field(default=30.0, ge=0.0, le=100.0)

    @model_validator(mode="after")
    def check_distinct_calibration(self) -> SettingsUpdateRequest:
        if math.isclose(self.dry_soil_value, self.wet_soil_value):
            raise ValueError("dry_soil_value and wet_soil_value must not be equal.")
        return self


class CalibrationPreviewPoint(BaseModel):
    moisture_pct: float
    mapped_raw: float


class LatestReadingPreview(BaseModel):
    plant_name: str
    soil_moisture_pct: float
    temperature_c: float
    air_humidity_pct: float
    ml_probability: float
    decision_threshold: float
    need_water: bool
    status_label: str
    decision_source: str


class SettingsWithPreviewResponse(BaseModel):
    settings: SettingsOut
    active_threshold: float
    calibration_preview: list[CalibrationPreviewPoint]
    latest_reading_preview: LatestReadingPreview | None = None
