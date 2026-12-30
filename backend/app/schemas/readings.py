"""Prediction, persisted reading, history, and IoT ingest schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

ReadingSource = Literal["manual", "simulator", "wokwi_iot"]
DecisionSource = Literal["ml_model", "emergency_guardrail"]


class SensorInputBase(BaseModel):
    soil_moisture_pct: float | None = Field(default=None, ge=0.0, le=100.0)
    soil_moisture_raw: float | None = Field(default=None, ge=-10000.0, le=10000.0)
    temperature_c: float = Field(..., ge=-10.0, le=60.0)
    air_humidity_pct: float = Field(..., ge=0.0, le=100.0)

    @model_validator(mode="after")
    def require_moisture_value(self) -> SensorInputBase:
        if self.soil_moisture_pct is None and self.soil_moisture_raw is None:
            raise ValueError("Provide either soil_moisture_pct or soil_moisture_raw.")
        return self


class PredictRequest(SensorInputBase):
    plant_id: int | None = None


class ReadingCreateRequest(SensorInputBase):
    source: ReadingSource = "manual"


class IoTIngestRequest(SensorInputBase):
    pass


class SensorInputSnapshot(BaseModel):
    soil_moisture_pct: float
    soil_moisture_raw: float
    temperature_c: float
    air_humidity_pct: float


class PredictionDetail(BaseModel):
    need_water: bool
    status_label: str
    ml_probability: float
    decision_threshold: float
    decision_source: DecisionSource
    guardrail_triggered: bool
    guardrail_min_moisture: float | None = None


class AgronomicDetail(BaseModel):
    vpd_kpa: float
    vpd_status: Literal["Low", "Optimal", "High"]
    vpd_guidance: str


class FeatureContribution(BaseModel):
    feature: str
    impact: float
    direction: Literal["increases_need", "reduces_need"]


class PredictionResponse(BaseModel):
    plant_id: int | None = None
    input: SensorInputSnapshot
    prediction: PredictionDetail
    agronomic: AgronomicDetail
    feature_contributions: list[FeatureContribution]


class ReadingResponse(BaseModel):
    id: int
    plant_id: int
    source: ReadingSource
    input: SensorInputSnapshot
    prediction: PredictionDetail
    agronomic: AgronomicDetail
    feature_contributions: list[FeatureContribution]
    watered: bool
    watered_at: datetime | None = None
    created_at: datetime


class HistorySummary(BaseModel):
    total_readings: int
    needs_watering_count: int
    watered_count: int
    avg_soil_moisture_pct: float | None = None
    latest_status: str | None = None


class HistoryResponse(BaseModel):
    plant_id: int
    plant_name: str
    summary: HistorySummary
    items: list[ReadingResponse]
