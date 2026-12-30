"""Plant CRUD, activation (Pick Plant), and IoT device API key endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import desc, select, update
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import generate_device_key
from app.db.models import Plant, SensorReading, User
from app.db.session import get_db
from app.schemas.plants import (
    DeviceKeyResponse,
    PlantCreateRequest,
    PlantLatestSnapshot,
    PlantOut,
    PlantUpdateRequest,
)

router = APIRouter(prefix="/plants", tags=["Plants"])


def _get_owned_plant(db: Session, user_id: int, plant_id: int) -> Plant:
    plant = db.scalar(select(Plant).where(Plant.id == plant_id, Plant.user_id == user_id))
    if plant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Plant not found.",
        )
    return plant


def _serialize_plant(db: Session, plant: Plant) -> PlantOut:
    latest = db.scalar(
        select(SensorReading)
        .where(SensorReading.plant_id == plant.id)
        .order_by(desc(SensorReading.created_at), desc(SensorReading.id))
        .limit(1)
    )
    snapshot = (
        PlantLatestSnapshot(
            id=latest.id,
            soil_moisture_pct=latest.soil_moisture_pct,
            temperature_c=latest.temperature_c,
            air_humidity_pct=latest.air_humidity_pct,
            vpd_kpa=latest.vpd_kpa,
            ml_probability=latest.ml_probability,
            need_water=latest.need_water,
            status_label="Needs Watering" if latest.need_water else "Healthy",
            decision_source=latest.decision_source,
            watered=latest.watered,
            created_at=latest.created_at,
        )
        if latest is not None
        else None
    )
    return PlantOut(
        id=plant.id,
        name=plant.name,
        scientific_name=plant.scientific_name,
        planted_on=plant.planted_on,
        growth_status=plant.growth_status,
        description=plant.description,
        notes=plant.notes,
        min_soil_moisture=plant.min_soil_moisture,
        photo_url=plant.photo_url,
        is_active=plant.is_active,
        has_device_key=bool(plant.device_api_key_hash),
        device_api_key_prefix=plant.device_api_key_prefix,
        latest_reading=snapshot,
        created_at=plant.created_at,
        updated_at=plant.updated_at,
    )


@router.get("", response_model=list[PlantOut])
def list_plants(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PlantOut]:
    """List all plants owned by the current user with latest reading snapshots."""
    plants = db.scalars(
        select(Plant)
        .where(Plant.user_id == current_user.id)
        .order_by(desc(Plant.is_active), desc(Plant.created_at))
    ).all()
    return [_serialize_plant(db, p) for p in plants]


@router.post("", response_model=PlantOut, status_code=status.HTTP_201_CREATED)
def create_plant(
    payload: PlantCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlantOut:
    """Create a new plant. Auto-activates it if the user has no active plant yet."""
    has_active = (
        db.scalar(
            select(Plant.id).where(Plant.user_id == current_user.id, Plant.is_active.is_(True))
        )
        is not None
    )
    plant = Plant(
        user_id=current_user.id,
        name=payload.name.strip(),
        scientific_name=payload.scientific_name.strip() if payload.scientific_name else None,
        planted_on=payload.planted_on,
        growth_status=payload.growth_status.strip(),
        description=payload.description.strip() if payload.description else None,
        notes=payload.notes.strip() if payload.notes else None,
        min_soil_moisture=payload.min_soil_moisture,
        photo_url=payload.photo_url.strip() if payload.photo_url else None,
        is_active=not has_active,
    )
    db.add(plant)
    db.commit()
    db.refresh(plant)
    return _serialize_plant(db, plant)


@router.get("/{plant_id}", response_model=PlantOut)
def get_plant(
    plant_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlantOut:
    plant = _get_owned_plant(db, current_user.id, plant_id)
    return _serialize_plant(db, plant)


@router.put("/{plant_id}", response_model=PlantOut)
def update_plant(
    plant_id: int,
    payload: PlantUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlantOut:
    """Update any editable plant field (fixes the semester 3 Edit Plant bug)."""
    plant = _get_owned_plant(db, current_user.id, plant_id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
            if field in {"scientific_name", "description", "notes", "photo_url"} and value == "":
                value = None
        setattr(plant, field, value)

    db.add(plant)
    db.commit()
    db.refresh(plant)
    return _serialize_plant(db, plant)


@router.delete("/{plant_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plant(
    plant_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    """Delete a plant and its cascaded readings/notifications."""
    plant = _get_owned_plant(db, current_user.id, plant_id)
    was_active = plant.is_active
    db.delete(plant)
    db.flush()

    if was_active:
        replacement = db.scalar(
            select(Plant)
            .where(Plant.user_id == current_user.id)
            .order_by(desc(Plant.created_at))
            .limit(1)
        )
        if replacement is not None:
            replacement.is_active = True
            db.add(replacement)

    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{plant_id}/activate", response_model=PlantOut)
def activate_plant(
    plant_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlantOut:
    """Mark one plant as active ('Pick Plant'), deactivating others for this user."""
    plant = _get_owned_plant(db, current_user.id, plant_id)
    db.execute(
        update(Plant).where(Plant.user_id == current_user.id).values(is_active=False)
    )
    plant.is_active = True
    db.add(plant)
    db.commit()
    db.refresh(plant)
    return _serialize_plant(db, plant)


@router.post("/{plant_id}/device-key", response_model=DeviceKeyResponse)
def generate_plant_device_key(
    plant_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DeviceKeyResponse:
    """Generate or rotate a per-plant X-Device-Key for ESP32 Wokwi IoT ingestion."""
    plant = _get_owned_plant(db, current_user.id, plant_id)
    plain_key, prefix, hashed = generate_device_key()
    plant.device_api_key_hash = hashed
    plant.device_api_key_prefix = prefix
    db.add(plant)
    db.commit()

    return DeviceKeyResponse(
        plant_id=plant.id,
        device_api_key=plain_key,
        prefix=prefix,
    )
