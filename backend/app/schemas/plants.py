"""Plant CRUD and per-plant IoT device key schemas."""

from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class PlantCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    scientific_name: str | None = Field(default=None, max_length=180)
    planted_on: date | None = None
    growth_status: str = Field(default="Healthy — Growing steadily", min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    notes: str | None = Field(default=None, max_length=1000)
    min_soil_moisture: float = Field(default=30.0, ge=0.0, le=100.0)
    photo_url: str | None = Field(default=None, max_length=500)


class PlantUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    scientific_name: str | None = Field(default=None, max_length=180)
    planted_on: date | None = None
    growth_status: str | None = Field(default=None, min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    notes: str | None = Field(default=None, max_length=1000)
    min_soil_moisture: float | None = Field(default=None, ge=0.0, le=100.0)
    photo_url: str | None = Field(default=None, max_length=500)


class PlantLatestSnapshot(BaseModel):
    id: int
    soil_moisture_pct: float
    temperature_c: float
    air_humidity_pct: float
    vpd_kpa: float
    ml_probability: float
    need_water: bool
    status_label: str
    decision_source: str
    watered: bool
    created_at: datetime


class PlantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    scientific_name: str | None = None
    planted_on: date | None = None
    growth_status: str
    description: str | None = None
    notes: str | None = None
    min_soil_moisture: float
    photo_url: str | None = None
    is_active: bool
    has_device_key: bool = False
    device_api_key_prefix: str | None = None
    latest_reading: PlantLatestSnapshot | None = None
    created_at: datetime
    updated_at: datetime


class DeviceKeyResponse(BaseModel):
    plant_id: int
    device_api_key: str
    prefix: str
    note: str = "Store this key securely; it will not be shown again."
