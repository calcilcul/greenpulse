"""Authenticated IoT telemetry ingestion endpoint (Wokwi ESP32 & real hardware)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.readings import serialize_reading
from app.api.settings import get_or_create_user_settings
from app.core.security import verify_device_key
from app.db.models import Plant, SensorReading
from app.db.session import get_db
from app.schemas.readings import IoTIngestRequest, ReadingResponse
from app.services.inference import get_inference_service
from app.services.notifications import notify_for_reading

router = APIRouter(prefix="/iot", tags=["IoT Ingest"])


def _authenticate_device(db: Session, device_key: str | None) -> Plant:
    if not device_key or len(device_key) < 8:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or malformed X-Device-Key header.",
        )

    prefix = device_key[:8]
    candidates = db.scalars(
        select(Plant).where(
            Plant.device_api_key_prefix == prefix,
            Plant.device_api_key_hash.is_not(None),
        )
    ).all()

    for plant in candidates:
        if plant.device_api_key_hash and verify_device_key(device_key, plant.device_api_key_hash):
            return plant

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid X-Device-Key.",
    )


@router.post("/ingest", response_model=ReadingResponse, status_code=status.HTTP_201_CREATED)
def ingest_iot_reading(
    payload: IoTIngestRequest,
    x_device_key: str | None = Header(default=None, alias="X-Device-Key"),
    db: Session = Depends(get_db),
) -> ReadingResponse:
    """Ingest a sensor reading from ESP32 / Wokwi authenticated by per-plant X-Device-Key."""
    plant = _authenticate_device(db, x_device_key)
    settings = get_or_create_user_settings(db, plant.user_id)

    ml = get_inference_service()
    if not ml.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML model artifacts are not available on the server.",
        )

    result = ml.evaluate(
        soil_moisture_pct=payload.soil_moisture_pct,
        soil_moisture_raw=payload.soil_moisture_raw,
        temperature_c=payload.temperature_c,
        air_humidity_pct=payload.air_humidity_pct,
        dry_soil_value=settings.dry_soil_value,
        wet_soil_value=settings.wet_soil_value,
        decision_sensitivity=settings.decision_sensitivity,
        min_soil_moisture=plant.min_soil_moisture,
    )

    reading = SensorReading(
        plant_id=plant.id,
        user_id=plant.user_id,
        source="wokwi_iot",
        soil_moisture_pct=result["input"]["soil_moisture_pct"],
        soil_moisture_raw=result["input"]["soil_moisture_raw"],
        temperature_c=result["input"]["temperature_c"],
        air_humidity_pct=result["input"]["air_humidity_pct"],
        vpd_kpa=result["agronomic"]["vpd_kpa"],
        ml_probability=result["prediction"]["ml_probability"],
        decision_threshold=result["prediction"]["decision_threshold"],
        need_water=result["prediction"]["need_water"],
        decision_source=result["prediction"]["decision_source"],
        feature_contributions_json=result["feature_contributions"],
        watered=False,
    )
    db.add(reading)
    db.flush()

    notify_for_reading(
        db,
        user_id=plant.user_id,
        plant=plant,
        reading=reading,
        agronomic=result["agronomic"],
    )
    db.commit()
    db.refresh(reading)
    return serialize_reading(reading, min_soil_moisture=plant.min_soil_moisture)
