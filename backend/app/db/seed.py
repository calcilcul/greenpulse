"""Idempotent Demo Account seeder for instant recruiter / portfolio walkthroughs."""

from __future__ import annotations

import math
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_default_calibration
from app.core.security import hash_password
from app.db.models import Notification, Plant, SensorReading, User, UserSetting

DEMO_EMAIL = "demo@greenpulse.app"
DEMO_PASSWORD = "DemoPassword123!"
DEMO_NAME = "Alex Rivera"

DEMO_PLANT_PHOTOS: dict[str, str] = {
    "Chamomile": "https://images.unsplash.com/photo-1763908161582-50ef781f19ee?auto=format&fit=crop&w=800&q=80",
    "Sweet Basil": "https://images.unsplash.com/photo-1630081015294-05e6a3044eeb?auto=format&fit=crop&w=800&q=80",
    "Monstera Deliciosa": "https://images.unsplash.com/photo-1700213040197-d13ed110bfb9?auto=format&fit=crop&w=800&q=80",
}


def _pct_to_raw(pct: float, dry: float, wet: float) -> float:
    return round(dry + (pct / 100.0) * (wet - dry), 2)


def _calc_vpd(temp_c: float, humidity_pct: float) -> float:
    svp = 0.61078 * math.exp((17.27 * temp_c) / (temp_c + 237.3))
    return round(max(0.0, svp * (1.0 - humidity_pct / 100.0)), 2)


def seed_demo_account(db: Session) -> User:
    """Create the pre-populated demo account if it does not already exist."""
    existing = db.scalar(select(User).where(User.email == DEMO_EMAIL))
    if existing is not None:
        demo_plants = db.scalars(select(Plant).where(Plant.user_id == existing.id)).all()
        updated = False
        for plant in demo_plants:
            photo = DEMO_PLANT_PHOTOS.get(plant.name)
            if photo and not plant.photo_url:
                plant.photo_url = photo
                updated = True
        if updated:
            db.commit()
            db.refresh(existing)
        return existing

    dry_val, wet_val = get_default_calibration()
    now = datetime.now(timezone.utc)

    demo_user = User(
        name=DEMO_NAME,
        email=DEMO_EMAIL,
        password_hash=hash_password(DEMO_PASSWORD),
        bio="Urban indoor gardener exploring smart watering & plant microclimate analytics.",
        country="Indonesia",
        city="Malang",
        phone="-",
        is_demo=True,
    )
    db.add(demo_user)
    db.flush()

    settings = UserSetting(
        user_id=demo_user.id,
        dry_soil_value=dry_val,
        wet_soil_value=wet_val,
        decision_sensitivity="balanced",
        default_moisture_threshold=30.0,
    )
    db.add(settings)

    chamomile = Plant(
        user_id=demo_user.id,
        name="Chamomile",
        scientific_name="Matricaria chamomilla",
        photo_url=DEMO_PLANT_PHOTOS["Chamomile"],
        planted_on=date(2026, 8, 14),
        growth_status="Blooming steadily",
        description="Bright windowsill herb pot with well-draining potting mix.",
        notes="Prefers gentle morning sunlight and consistent moderate moisture.",
        min_soil_moisture=30.0,
        is_active=True,
    )
    basil = Plant(
        user_id=demo_user.id,
        name="Sweet Basil",
        scientific_name="Ocimum basilicum",
        photo_url=DEMO_PLANT_PHOTOS["Sweet Basil"],
        planted_on=date(2026, 9, 2),
        growth_status="Leafy & vigorous",
        description="Kitchen counter culinary herb planted in ceramic pot.",
        notes="Pinch flower buds early to encourage fuller leaf growth.",
        min_soil_moisture=35.0,
        is_active=False,
    )
    monstera = Plant(
        user_id=demo_user.id,
        name="Monstera Deliciosa",
        scientific_name="Monstera deliciosa",
        photo_url=DEMO_PLANT_PHOTOS["Monstera Deliciosa"],
        planted_on=date(2026, 6, 10),
        growth_status="New leaf unfurling",
        description="Living room indirect-light tropical foliage plant.",
        notes="Allow the top soil layer to dry slightly before watering.",
        min_soil_moisture=25.0,
        is_active=False,
    )
    db.add_all([chamomile, basil, monstera])
    db.flush()

    # 8 realistic historical readings spanning the past 5 days
    reading_specs = [
        # (plant, hours_ago, source, moisture_pct, temp_c, hum_pct, prob, need_water, decision_source, watered)
        (chamomile, 108, "manual", 74.0, 24.5, 66.0, 0.002, False, "ml_model", False),
        (chamomile, 84, "manual", 58.0, 26.2, 60.0, 0.145, False, "ml_model", False),
        (chamomile, 60, "manual", 36.0, 28.1, 52.0, 0.996, True, "ml_model", True),
        (chamomile, 36, "simulator", 69.0, 25.0, 63.0, 0.008, False, "ml_model", False),
        (chamomile, 4, "manual", 26.0, 29.8, 49.0, 0.999, True, "emergency_guardrail", False),
        (basil, 72, "manual", 42.0, 27.4, 57.0, 0.964, True, "ml_model", True),
        (basil, 12, "manual", 64.0, 25.3, 62.0, 0.031, False, "ml_model", False),
        (monstera, 24, "manual", 71.0, 24.0, 68.0, 0.004, False, "ml_model", False),
    ]

    created_readings: list[SensorReading] = []
    for plant, hours_ago, source, m_pct, temp, hum, prob, need_water, d_src, watered in reading_specs:
        created_at = now - timedelta(hours=hours_ago)
        impact_sign = "increases_need" if need_water else "reduces_need"
        reading = SensorReading(
            plant_id=plant.id,
            user_id=demo_user.id,
            source=source,
            soil_moisture_pct=m_pct,
            soil_moisture_raw=_pct_to_raw(m_pct, dry_val, wet_val),
            temperature_c=temp,
            air_humidity_pct=hum,
            vpd_kpa=_calc_vpd(temp, hum),
            ml_probability=prob,
            decision_threshold=0.50,
            need_water=need_water,
            decision_source=d_src,
            feature_contributions_json=[
                {"feature": "Soil Moisture", "impact": round((0.5 - m_pct / 100.0) * 14.0, 3), "direction": impact_sign},
                {"feature": "Temperature", "impact": round((temp - 28.0) * 0.01, 3), "direction": "increases_need" if temp > 28.0 else "reduces_need"},
                {"feature": "Air Humidity", "impact": round((60.0 - hum) * 0.005, 3), "direction": "increases_need" if hum < 60.0 else "reduces_need"},
            ],
            watered=watered,
            watered_at=(created_at + timedelta(minutes=25)) if watered else None,
            created_at=created_at,
        )
        created_readings.append(reading)

    db.add_all(created_readings)
    db.flush()

    notifications = [
        Notification(
            user_id=demo_user.id,
            plant_id=chamomile.id,
            reading_id=created_readings[2].id,
            type="watered_confirmed",
            title="Chamomile watered",
            message="You marked Chamomile as watered after its 36% moisture alert.",
            is_read=True,
            created_at=now - timedelta(hours=59, minutes=30),
        ),
        Notification(
            user_id=demo_user.id,
            plant_id=basil.id,
            reading_id=created_readings[5].id,
            type="watered_confirmed",
            title="Sweet Basil watered",
            message="You marked Sweet Basil as watered after its 42% moisture alert.",
            is_read=True,
            created_at=now - timedelta(hours=71),
        ),
        Notification(
            user_id=demo_user.id,
            plant_id=chamomile.id,
            reading_id=created_readings[4].id,
            type="guardrail_alert",
            title="Emergency Guardrail: Chamomile needs water",
            message="Soil moisture dropped to 26% (below the 30% minimum guardrail). High VPD detected.",
            is_read=False,
            created_at=now - timedelta(hours=4),
        ),
    ]
    db.add_all(notifications)
    db.commit()
    db.refresh(demo_user)
    return demo_user
