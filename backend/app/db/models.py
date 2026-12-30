"""Relational ORM models matching docs/architecture.md (5 tables)."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


# Use native PostgreSQL JSONB in dev/prod, transparently falling back to JSON in SQLite unit tests
JSONBCompat = JSONB().with_variant(JSON(), "sqlite")


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)
    city: Mapped[str | None] = mapped_column(String(100), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    settings: Mapped[UserSetting | None] = relationship(
        "UserSetting", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    plants: Mapped[list[Plant]] = relationship(
        "Plant", back_populates="user", cascade="all, delete-orphan"
    )
    readings: Mapped[list[SensorReading]] = relationship(
        "SensorReading", back_populates="user", cascade="all, delete-orphan"
    )
    notifications: Mapped[list[Notification]] = relationship(
        "Notification", back_populates="user", cascade="all, delete-orphan"
    )


class UserSetting(Base):
    __tablename__ = "user_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    dry_soil_value: Mapped[float] = mapped_column(Float, default=320.0, nullable=False)
    wet_soil_value: Mapped[float] = mapped_column(Float, default=980.0, nullable=False)
    decision_sensitivity: Mapped[str] = mapped_column(String(30), default="balanced", nullable=False)
    default_moisture_threshold: Mapped[float] = mapped_column(Float, default=30.0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    user: Mapped[User] = relationship("User", back_populates="settings")


class Plant(Base):
    __tablename__ = "plants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    scientific_name: Mapped[str | None] = mapped_column(String(180), nullable=True)
    planted_on: Mapped[date | None] = mapped_column(Date, nullable=True)
    growth_status: Mapped[str] = mapped_column(
        String(120), default="Healthy — Growing steadily", nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    min_soil_moisture: Mapped[float] = mapped_column(Float, default=30.0, nullable=False)
    photo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    device_api_key_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    device_api_key_prefix: Mapped[str | None] = mapped_column(String(16), index=True, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    user: Mapped[User] = relationship("User", back_populates="plants")
    readings: Mapped[list[SensorReading]] = relationship(
        "SensorReading", back_populates="plant", cascade="all, delete-orphan"
    )
    notifications: Mapped[list[Notification]] = relationship(
        "Notification", back_populates="plant", cascade="all, delete-orphan"
    )


class SensorReading(Base):
    __tablename__ = "sensor_readings"
    __table_args__ = (
        Index("ix_sensor_readings_plant_created", "plant_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    plant_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("plants.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    source: Mapped[str] = mapped_column(String(30), default="manual", nullable=False)
    soil_moisture_pct: Mapped[float] = mapped_column(Float, nullable=False)
    soil_moisture_raw: Mapped[float] = mapped_column(Float, nullable=False)
    temperature_c: Mapped[float] = mapped_column(Float, nullable=False)
    air_humidity_pct: Mapped[float] = mapped_column(Float, nullable=False)
    vpd_kpa: Mapped[float] = mapped_column(Float, nullable=False)
    ml_probability: Mapped[float] = mapped_column(Float, nullable=False)
    decision_threshold: Mapped[float] = mapped_column(Float, default=0.50, nullable=False)
    need_water: Mapped[bool] = mapped_column(Boolean, nullable=False)
    decision_source: Mapped[str] = mapped_column(String(40), default="ml_model", nullable=False)
    feature_contributions_json: Mapped[list[dict[str, Any]]] = mapped_column(
        JSONBCompat, default=list, nullable=False
    )
    watered: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    watered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    plant: Mapped[Plant] = relationship("Plant", back_populates="readings")
    user: Mapped[User] = relationship("User", back_populates="readings")
    notifications: Mapped[list[Notification]] = relationship(
        "Notification", back_populates="reading"
    )


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index("ix_notifications_user_read_created", "user_id", "is_read", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    plant_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("plants.id", ondelete="CASCADE"), nullable=True
    )
    reading_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("sensor_readings.id", ondelete="SET NULL"), nullable=True
    )
    type: Mapped[str] = mapped_column(String(40), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    user: Mapped[User] = relationship("User", back_populates="notifications")
    plant: Mapped[Plant | None] = relationship("Plant", back_populates="notifications")
    reading: Mapped[SensorReading | None] = relationship("SensorReading", back_populates="notifications")
