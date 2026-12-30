"""Prediction, persisted monitoring readings, history analytics, CSV export, and watering action."""

from __future__ import annotations

import csv
import io
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.plants import _get_owned_plant
from app.api.settings import get_or_create_user_settings
from app.db.models import Plant, SensorReading, User, utc_now
from app.db.session import get_db
from app.schemas.readings import (
    AgronomicDetail,
    FeatureContribution,
    HistoryResponse,
    HistorySummary,
    PredictionDetail,
    PredictionResponse,
    PredictRequest,
    ReadingCreateRequest,
    ReadingResponse,
    ReadingSource,
    SensorInputSnapshot,
)
from app.services.inference import get_inference_service
from app.services.notifications import create_notification, notify_for_reading
from app.services.vpd import calculate_vpd

router = APIRouter(tags=["Predictions & Readings"])


def serialize_reading(row: SensorReading, min_soil_moisture: float | None = None) -> ReadingResponse:
    """Convert a persisted SensorReading ORM row into ReadingResponse."""
    agronomic = calculate_vpd(row.temperature_c, row.air_humidity_pct)
    guardrail_triggered = row.decision_source == "emergency_guardrail"
    contributions = [
        FeatureContribution(**item) for item in (row.feature_contributions_json or [])
    ]
    return ReadingResponse(
        id=row.id,
        plant_id=row.plant_id,
        source=row.source,  # type: ignore[arg-type]
        input=SensorInputSnapshot(
            soil_moisture_pct=row.soil_moisture_pct,
            soil_moisture_raw=row.soil_moisture_raw,
            temperature_c=row.temperature_c,
            air_humidity_pct=row.air_humidity_pct,
        ),
        prediction=PredictionDetail(
            need_water=row.need_water,
            status_label="Needs Watering" if row.need_water else "Healthy",
            ml_probability=row.ml_probability,
            decision_threshold=row.decision_threshold,
            decision_source=row.decision_source,  # type: ignore[arg-type]
            guardrail_triggered=guardrail_triggered,
            guardrail_min_moisture=min_soil_moisture,
        ),
        agronomic=AgronomicDetail(**agronomic),
        feature_contributions=contributions,
        watered=row.watered,
        watered_at=row.watered_at,
        created_at=row.created_at,
    )


@router.post("/predict", response_model=PredictionResponse)
def predict_simulation(
    payload: PredictRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PredictionResponse:
    """Stateless simulation mode — evaluates hybrid AI without saving to History."""
    settings = get_or_create_user_settings(db, current_user.id)
    min_moisture: float | None = None
    if payload.plant_id is not None:
        plant = _get_owned_plant(db, current_user.id, payload.plant_id)
        min_moisture = plant.min_soil_moisture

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
        min_soil_moisture=min_moisture,
    )
    return PredictionResponse(plant_id=payload.plant_id, **result)


@router.post(
    "/plants/{plant_id}/readings",
    response_model=ReadingResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_plant_reading(
    plant_id: int,
    payload: ReadingCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReadingResponse:
    """Run hybrid AI inference, persist reading to PostgreSQL, and emit alerts if needed."""
    plant = _get_owned_plant(db, current_user.id, plant_id)
    settings = get_or_create_user_settings(db, current_user.id)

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
        user_id=current_user.id,
        source=payload.source,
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
        user_id=current_user.id,
        plant=plant,
        reading=reading,
        agronomic=result["agronomic"],
    )

    db.commit()
    db.refresh(reading)
    return serialize_reading(reading, min_soil_moisture=plant.min_soil_moisture)


@router.get("/plants/{plant_id}/readings", response_model=HistoryResponse)
def list_plant_readings(
    plant_id: int,
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    source: ReadingSource | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> HistoryResponse:
    """Return scoped reading history with summary stats (always includes plant_name)."""
    plant = _get_owned_plant(db, current_user.id, plant_id)

    base_q = select(SensorReading).where(
        SensorReading.plant_id == plant.id,
        SensorReading.user_id == current_user.id,
    )
    if source is not None:
        base_q = base_q.where(SensorReading.source == source)

    all_matching = db.scalars(
        base_q.order_by(desc(SensorReading.created_at), desc(SensorReading.id))
    ).all()

    total = len(all_matching)
    needs_watering_count = sum(1 for r in all_matching if r.need_water)
    watered_count = sum(1 for r in all_matching if r.watered)
    avg_moisture = (
        round(sum(r.soil_moisture_pct for r in all_matching) / total, 1)
        if total > 0
        else None
    )
    latest_status = (
        ("Needs Watering" if all_matching[0].need_water else "Healthy") if total > 0 else None
    )

    page_items = all_matching[offset : offset + limit]
    return HistoryResponse(
        plant_id=plant.id,
        plant_name=plant.name,
        summary=HistorySummary(
            total_readings=total,
            needs_watering_count=needs_watering_count,
            watered_count=watered_count,
            avg_soil_moisture_pct=avg_moisture,
            latest_status=latest_status,
        ),
        items=[serialize_reading(r, min_soil_moisture=plant.min_soil_moisture) for r in page_items],
    )


@router.get("/plants/{plant_id}/readings/export")
def export_plant_readings_csv(
    plant_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    """Export the active plant's reading history as a downloadable CSV file."""
    plant = _get_owned_plant(db, current_user.id, plant_id)
    rows = db.scalars(
        select(SensorReading)
        .where(SensorReading.plant_id == plant.id, SensorReading.user_id == current_user.id)
        .order_by(desc(SensorReading.created_at), desc(SensorReading.id))
    ).all()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "id",
            "plant_name",
            "created_at",
            "source",
            "soil_moisture_pct",
            "soil_moisture_raw",
            "temperature_c",
            "air_humidity_pct",
            "vpd_kpa",
            "ml_probability",
            "decision_threshold",
            "need_water",
            "decision_source",
            "watered",
            "watered_at",
        ]
    )
    for r in rows:
        writer.writerow(
            [
                r.id,
                plant.name,
                r.created_at.isoformat(),
                r.source,
                r.soil_moisture_pct,
                r.soil_moisture_raw,
                r.temperature_c,
                r.air_humidity_pct,
                r.vpd_kpa,
                r.ml_probability,
                r.decision_threshold,
                r.need_water,
                r.decision_source,
                r.watered,
                r.watered_at.isoformat() if r.watered_at else "",
            ]
        )

    buf.seek(0)
    safe_name = "".join(ch if ch.isalnum() or ch in {"-", "_"} else "_" for ch in plant.name.lower())
    headers = {"Content-Disposition": f'attachment; filename="greenpulse_{safe_name}_history.csv"'}
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv", headers=headers)


@router.patch("/readings/{reading_id}/watered", response_model=ReadingResponse)
def mark_reading_watered(
    reading_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReadingResponse:
    """Mark a reading as watered and record a confirmation notification."""
    row = db.execute(
        select(SensorReading, Plant)
        .join(Plant, SensorReading.plant_id == Plant.id)
        .where(SensorReading.id == reading_id, SensorReading.user_id == current_user.id)
    ).first()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reading not found.",
        )

    reading, plant = row
    if not reading.watered:
        reading.watered = True
        reading.watered_at = utc_now()
        db.add(reading)
        create_notification(
            db,
            user_id=current_user.id,
            plant_id=plant.id,
            reading_id=reading.id,
            notif_type="watered_confirmed",
            title=f"{plant.name} watered",
            message=(
                f"You marked {plant.name} as watered "
                f"(recorded at {reading.soil_moisture_pct:.1f}% soil moisture)."
            ),
        )
        db.commit()
        db.refresh(reading)

    return serialize_reading(reading, min_soil_moisture=plant.min_soil_moisture)
