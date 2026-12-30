"""Sensor calibration and decision sensitivity settings endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import get_default_calibration
from app.db.models import Plant, SensorReading, User, UserSetting
from app.db.session import get_db
from app.schemas.settings import (
    CalibrationPreviewPoint,
    LatestReadingPreview,
    SettingsOut,
    SettingsUpdateRequest,
    SettingsWithPreviewResponse,
)
from app.services.calibration import pct_to_raw
from app.services.inference import get_inference_service

router = APIRouter(prefix="/settings", tags=["Settings"])


def get_or_create_user_settings(db: Session, user_id: int) -> UserSetting:
    """Fetch user settings or lazily create metadata defaults if missing."""
    settings = db.scalar(select(UserSetting).where(UserSetting.user_id == user_id))
    if settings is None:
        dry_val, wet_val = get_default_calibration()
        settings = UserSetting(
            user_id=user_id,
            dry_soil_value=dry_val,
            wet_soil_value=wet_val,
            decision_sensitivity="balanced",
            default_moisture_threshold=30.0,
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def _build_settings_response(db: Session, user_id: int, settings: UserSetting) -> SettingsWithPreviewResponse:
    ml = get_inference_service()
    active_threshold = ml.get_threshold(settings.decision_sensitivity)

    preview_points = [
        CalibrationPreviewPoint(
            moisture_pct=pct,
            mapped_raw=round(pct_to_raw(pct, settings.dry_soil_value, settings.wet_soil_value), 1),
        )
        for pct in (20.0, 50.0, 80.0)
    ]

    latest_preview: LatestReadingPreview | None = None
    latest_row = db.execute(
        select(SensorReading, Plant)
        .join(Plant, SensorReading.plant_id == Plant.id)
        .where(SensorReading.user_id == user_id)
        .order_by(desc(SensorReading.created_at))
        .limit(1)
    ).first()

    if latest_row is not None and ml.is_loaded:
        reading, plant = latest_row
        eval_res = ml.evaluate(
            soil_moisture_pct=reading.soil_moisture_pct,
            soil_moisture_raw=None,
            temperature_c=reading.temperature_c,
            air_humidity_pct=reading.air_humidity_pct,
            dry_soil_value=settings.dry_soil_value,
            wet_soil_value=settings.wet_soil_value,
            decision_sensitivity=settings.decision_sensitivity,
            min_soil_moisture=plant.min_soil_moisture,
        )
        pred = eval_res["prediction"]
        latest_preview = LatestReadingPreview(
            plant_name=plant.name,
            soil_moisture_pct=reading.soil_moisture_pct,
            temperature_c=reading.temperature_c,
            air_humidity_pct=reading.air_humidity_pct,
            ml_probability=pred["ml_probability"],
            decision_threshold=pred["decision_threshold"],
            need_water=pred["need_water"],
            status_label=pred["status_label"],
            decision_source=pred["decision_source"],
        )

    return SettingsWithPreviewResponse(
        settings=SettingsOut.model_validate(settings),
        active_threshold=active_threshold,
        calibration_preview=preview_points,
        latest_reading_preview=latest_preview,
    )


@router.get("", response_model=SettingsWithPreviewResponse)
def get_settings_endpoint(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SettingsWithPreviewResponse:
    """Return user calibration & sensitivity settings with live decision preview."""
    settings = get_or_create_user_settings(db, current_user.id)
    return _build_settings_response(db, current_user.id, settings)


@router.put("", response_model=SettingsWithPreviewResponse)
def update_settings_endpoint(
    payload: SettingsUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SettingsWithPreviewResponse:
    """Persist new calibration/sensitivity settings (immediately active for AI inference)."""
    settings = get_or_create_user_settings(db, current_user.id)
    settings.dry_soil_value = payload.dry_soil_value
    settings.wet_soil_value = payload.wet_soil_value
    settings.decision_sensitivity = payload.decision_sensitivity
    settings.default_moisture_threshold = payload.default_moisture_threshold

    db.add(settings)
    db.commit()
    db.refresh(settings)
    return _build_settings_response(db, current_user.id, settings)


@router.post("/reset", response_model=SettingsWithPreviewResponse)
def reset_settings_endpoint(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SettingsWithPreviewResponse:
    """Reset calibration & sensitivity settings back to ML metadata defaults."""
    dry_val, wet_val = get_default_calibration()
    settings = get_or_create_user_settings(db, current_user.id)
    settings.dry_soil_value = dry_val
    settings.wet_soil_value = wet_val
    settings.decision_sensitivity = "balanced"
    settings.default_moisture_threshold = 30.0

    db.add(settings)
    db.commit()
    db.refresh(settings)
    return _build_settings_response(db, current_user.id, settings)
