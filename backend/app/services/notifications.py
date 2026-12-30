"""Notification creation helper service."""

from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from app.db.models import Notification, Plant, SensorReading


def create_notification(
    db: Session,
    *,
    user_id: int,
    notif_type: str,
    title: str,
    message: str,
    plant_id: int | None = None,
    reading_id: int | None = None,
) -> Notification:
    """Insert a new Notification row (caller commits transaction)."""
    notif = Notification(
        user_id=user_id,
        plant_id=plant_id,
        reading_id=reading_id,
        type=notif_type,
        title=title,
        message=message,
        is_read=False,
    )
    db.add(notif)
    return notif


def notify_for_reading(
    db: Session,
    *,
    user_id: int,
    plant: Plant,
    reading: SensorReading,
    agronomic: dict[str, Any],
) -> Notification | None:
    """Emit appropriate notification based on decision source, watering need, and source."""
    vpd_note = f"VPD {agronomic['vpd_kpa']} kPa ({agronomic['vpd_status']})."

    if reading.decision_source == "emergency_guardrail":
        return create_notification(
            db,
            user_id=user_id,
            plant_id=plant.id,
            reading_id=reading.id,
            notif_type="guardrail_alert",
            title=f"Emergency Guardrail: {plant.name} needs water",
            message=(
                f"Soil moisture dropped to {reading.soil_moisture_pct:.1f}% "
                f"(below {plant.min_soil_moisture:.1f}% minimum). {vpd_note}"
            ),
        )

    if reading.need_water:
        return create_notification(
            db,
            user_id=user_id,
            plant_id=plant.id,
            reading_id=reading.id,
            notif_type="watering_needed",
            title=f"{plant.name} needs watering",
            message=(
                f"ML model predicted watering need ({reading.ml_probability * 100:.1f}% confidence) "
                f"at {reading.soil_moisture_pct:.1f}% soil moisture. {vpd_note}"
            ),
        )

    if reading.source == "wokwi_iot":
        return create_notification(
            db,
            user_id=user_id,
            plant_id=plant.id,
            reading_id=reading.id,
            notif_type="iot_ingested",
            title=f"IoT reading received for {plant.name}",
            message=(
                f"ESP32 sensor logged {reading.soil_moisture_pct:.1f}% moisture "
                f"(Healthy). {vpd_note}"
            ),
        )

    return None
