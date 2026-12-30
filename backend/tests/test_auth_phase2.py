"""Phase 2 automated tests: ORM schema (5 tables), health check, JWT auth, and demo seeder."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect, select
from sqlalchemy.orm import sessionmaker

# Ensure backend/ is importable when pytest runs from repo root
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.security import generate_device_key, verify_device_key
from app.db.models import Notification, Plant, SensorReading, User, UserSetting
from app.db.session import Base, create_db_engine, get_db
from app.main import app


@pytest.fixture()
def test_db_session_factory(tmp_path: Path):
    """Provide an isolated temporary database per test (zero side effects on local PostgreSQL)."""
    db_file = tmp_path / "test_greenpulse.db"
    engine = create_db_engine(f"sqlite:///{db_file}")
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    try:
        yield engine, TestingSessionLocal
    finally:
        engine.dispose()


@pytest.fixture()
def client(test_db_session_factory):
    _, TestingSessionLocal = test_db_session_factory

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_all_five_tables_created(test_db_session_factory) -> None:
    engine, _ = test_db_session_factory
    tables = set(inspect(engine).get_table_names())
    expected = {"users", "user_settings", "plants", "sensor_readings", "notifications"}
    assert expected.issubset(tables)


def test_health_endpoint_reports_model_and_db(client: TestClient) -> None:
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"
    assert body["model_loaded"] is True
    assert body["algorithm"] == "LogisticRegression"
    assert body["model_version"] == "2.0.0"


def test_register_creates_user_and_default_settings(client: TestClient, test_db_session_factory) -> None:
    _, TestingSessionLocal = test_db_session_factory
    payload = {
        "name": "Ical Dev",
        "email": "  ICAL@Example.com  ",
        "password": "StrongPassword123!",
    }
    resp = client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["token_type"] == "bearer"
    assert data["access_token"]
    assert data["user"]["email"] == "ical@example.com"
    assert data["user"]["is_demo"] is False

    # Verify Argon2 hash & default UserSetting row
    with TestingSessionLocal() as db:
        user = db.scalar(select(User).where(User.email == "ical@example.com"))
        assert user is not None
        assert user.password_hash != "StrongPassword123!"
        assert user.password_hash.startswith("$argon2")
        settings = db.scalar(select(UserSetting).where(UserSetting.user_id == user.id))
        assert settings is not None
        assert settings.dry_soil_value == 320.0
        assert settings.wet_soil_value == 980.0
        assert settings.decision_sensitivity == "balanced"


def test_register_duplicate_email_returns_409(client: TestClient) -> None:
    payload = {"name": "User One", "email": "dup@example.com", "password": "Password123!"}
    assert client.post("/api/v1/auth/register", json=payload).status_code == 201
    dup = client.post("/api/v1/auth/register", json=payload)
    assert dup.status_code == 409


def test_login_success_and_invalid_password(client: TestClient) -> None:
    client.post(
        "/api/v1/auth/register",
        json={"name": "Alice", "email": "alice@example.com", "password": "ValidPassword99"},
    )

    bad = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "WrongPassword"},
    )
    assert bad.status_code == 401

    good = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "ValidPassword99"},
    )
    assert good.status_code == 200
    assert good.json()["access_token"]


def test_auth_me_requires_valid_bearer_token(client: TestClient) -> None:
    assert client.get("/api/v1/auth/me").status_code == 401
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": "Bearer not-a-real-jwt"}).status_code
        == 401
    )

    reg = client.post(
        "/api/v1/auth/register",
        json={"name": "Bob", "email": "bob@example.com", "password": "BobPassword123"},
    )
    token = reg.json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "bob@example.com"


def test_demo_login_seeds_idempotently(client: TestClient, test_db_session_factory) -> None:
    _, TestingSessionLocal = test_db_session_factory

    first = client.post("/api/v1/auth/demo")
    second = client.post("/api/v1/auth/demo")
    assert first.status_code == 200
    assert second.status_code == 200
    assert first.json()["user"]["is_demo"] is True
    assert first.json()["user"]["email"] == "demo@greenpulse.app"

    with TestingSessionLocal() as db:
        assert len(db.scalars(select(User).where(User.email == "demo@greenpulse.app")).all()) == 1
        assert len(db.scalars(select(Plant)).all()) == 3
        assert len(db.scalars(select(SensorReading)).all()) == 8
        assert len(db.scalars(select(Notification)).all()) == 3


def test_device_key_generation_and_verification() -> None:
    plain, prefix, hashed = generate_device_key()
    assert plain.startswith("gp_")
    assert prefix == plain[:8]
    assert verify_device_key(plain, hashed) is True
    assert verify_device_key("gp_wrong_key", hashed) is False
