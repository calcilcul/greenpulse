"""Phase 3 automated tests: hybrid ML engine, settings, plants CRUD, readings, CSV, profile, notifications, and IoT ingest."""

from __future__ import annotations

import math
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.models import SensorReading
from app.db.session import Base, create_db_engine, get_db
from app.main import app


@pytest.fixture()
def test_db_session_factory(tmp_path: Path):
    db_file = tmp_path / "test_greenpulse_p3.db"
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


def _register_and_headers(client: TestClient, email: str, name: str = "Test User") -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/register",
        json={"name": name, "email": email, "password": "Password123!"},
    )
    assert resp.status_code == 201
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_settings_validation_update_and_reset(client: TestClient) -> None:
    headers = _register_and_headers(client, "settings@example.com")

    initial = client.get("/api/v1/settings", headers=headers)
    assert initial.status_code == 200
    body = initial.json()
    assert body["settings"]["dry_soil_value"] == 320.0
    assert body["settings"]["wet_soil_value"] == 980.0
    assert body["active_threshold"] == 0.50
    assert len(body["calibration_preview"]) == 3

    # Equal dry/wet values must fail validation
    bad = client.put(
        "/api/v1/settings",
        headers=headers,
        json={
            "dry_soil_value": 500.0,
            "wet_soil_value": 500.0,
            "decision_sensitivity": "balanced",
            "default_moisture_threshold": 30.0,
        },
    )
    assert bad.status_code == 422

    # Valid update to conservative sensitivity
    updated = client.put(
        "/api/v1/settings",
        headers=headers,
        json={
            "dry_soil_value": 300.0,
            "wet_soil_value": 960.0,
            "decision_sensitivity": "conservative",
            "default_moisture_threshold": 35.0,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["active_threshold"] == 0.35

    reset = client.post("/api/v1/settings/reset", headers=headers)
    assert reset.status_code == 200
    assert reset.json()["settings"]["dry_soil_value"] == 320.0
    assert reset.json()["active_threshold"] == 0.50


def test_plants_crud_activation_and_user_isolation(client: TestClient) -> None:
    h1 = _register_and_headers(client, "owner1@example.com", "Owner One")
    h2 = _register_and_headers(client, "owner2@example.com", "Owner Two")

    p1 = client.post(
        "/api/v1/plants",
        headers=h1,
        json={"name": "Chamomile", "scientific_name": "Matricaria chamomilla", "min_soil_moisture": 30.0},
    )
    assert p1.status_code == 201
    p1_id = p1.json()["id"]
    assert p1.json()["is_active"] is True

    p2 = client.post("/api/v1/plants", headers=h1, json={"name": "Basil", "min_soil_moisture": 35.0})
    assert p2.status_code == 201
    p2_id = p2.json()["id"]
    assert p2.json()["is_active"] is False

    # Edit plant (fixes semester 3 broken Edit)
    edited = client.put(
        f"/api/v1/plants/{p1_id}",
        headers=h1,
        json={"name": "German Chamomile", "min_soil_moisture": 32.0, "notes": "Sunny window"},
    )
    assert edited.status_code == 200
    assert edited.json()["name"] == "German Chamomile"
    assert edited.json()["min_soil_moisture"] == 32.0
    assert edited.json()["notes"] == "Sunny window"

    # Cross-user isolation must return 404
    assert client.get(f"/api/v1/plants/{p1_id}", headers=h2).status_code == 404
    assert client.put(f"/api/v1/plants/{p1_id}", headers=h2, json={"name": "Hacked"}).status_code == 404
    assert client.delete(f"/api/v1/plants/{p1_id}", headers=h2).status_code == 404

    # Activate plant 2
    act = client.post(f"/api/v1/plants/{p2_id}/activate", headers=h1)
    assert act.status_code == 200
    assert act.json()["is_active"] is True

    # Delete active plant 2 -> plant 1 should auto-promote back to active
    assert client.delete(f"/api/v1/plants/{p2_id}", headers=h1).status_code == 204
    remaining = client.get("/api/v1/plants", headers=h1).json()
    assert len(remaining) == 1
    assert remaining[0]["id"] == p1_id
    assert remaining[0]["is_active"] is True


def test_hybrid_predict_stateless_and_guardrail_vs_ml(client: TestClient, test_db_session_factory) -> None:
    _, TestingSessionLocal = test_db_session_factory
    headers = _register_and_headers(client, "ml@example.com")
    plant = client.post(
        "/api/v1/plants", headers=headers, json={"name": "Mint", "min_soil_moisture": 30.0}
    ).json()

    # 1. Dry below guardrail (20%) -> emergency_guardrail
    dry_res = client.post(
        "/api/v1/predict",
        headers=headers,
        json={"soil_moisture_pct": 20.0, "temperature_c": 32.0, "air_humidity_pct": 40.0, "plant_id": plant["id"]},
    )
    assert dry_res.status_code == 200
    dry_body = dry_res.json()
    assert dry_body["prediction"]["need_water"] is True
    assert dry_body["prediction"]["decision_source"] == "emergency_guardrail"
    assert dry_body["prediction"]["guardrail_triggered"] is True
    assert math.isfinite(dry_body["prediction"]["ml_probability"])
    assert dry_body["agronomic"]["vpd_status"] == "High"
    assert len(dry_body["feature_contributions"]) == 3

    # 2. Above guardrail but still dry enough for ML (45%) -> ml_model decides
    mid_res = client.post(
        "/api/v1/predict",
        headers=headers,
        json={"soil_moisture_pct": 45.0, "temperature_c": 26.0, "air_humidity_pct": 60.0, "plant_id": plant["id"]},
    )
    assert mid_res.status_code == 200
    mid_body = mid_res.json()
    assert mid_body["prediction"]["need_water"] is True
    assert mid_body["prediction"]["decision_source"] == "ml_model"
    assert mid_body["prediction"]["guardrail_triggered"] is False

    # 3. Wet (80%) -> Healthy
    wet_res = client.post(
        "/api/v1/predict",
        headers=headers,
        json={"soil_moisture_pct": 80.0, "temperature_c": 24.0, "air_humidity_pct": 65.0, "plant_id": plant["id"]},
    )
    assert wet_res.status_code == 200
    wet_body = wet_res.json()
    assert wet_body["prediction"]["need_water"] is False
    assert wet_body["prediction"]["status_label"] == "Healthy"
    assert wet_body["agronomic"]["vpd_status"] == "Optimal"

    # Stateless /predict must NOT insert any DB readings
    with TestingSessionLocal() as db:
        assert len(db.scalars(select(SensorReading)).all()) == 0


def test_readings_history_csv_watered_and_notifications(client: TestClient) -> None:
    headers = _register_and_headers(client, "hist@example.com")
    plant = client.post(
        "/api/v1/plants", headers=headers, json={"name": "Rosemary", "min_soil_moisture": 30.0}
    ).json()

    r1 = client.post(
        f"/api/v1/plants/{plant['id']}/readings",
        headers=headers,
        json={"soil_moisture_pct": 25.0, "temperature_c": 30.0, "air_humidity_pct": 50.0, "source": "manual"},
    )
    assert r1.status_code == 201
    r1_id = r1.json()["id"]
    assert r1.json()["prediction"]["decision_source"] == "emergency_guardrail"

    r2 = client.post(
        f"/api/v1/plants/{plant['id']}/readings",
        headers=headers,
        json={"soil_moisture_pct": 82.0, "temperature_c": 24.0, "air_humidity_pct": 65.0, "source": "simulator"},
    )
    assert r2.status_code == 201

    hist = client.get(f"/api/v1/plants/{plant['id']}/readings", headers=headers)
    assert hist.status_code == 200
    hist_body = hist.json()
    assert hist_body["plant_name"] == "Rosemary"
    assert hist_body["summary"]["total_readings"] == 2
    assert hist_body["summary"]["needs_watering_count"] == 1
    assert hist_body["summary"]["watered_count"] == 0

    # Mark dry reading as watered -> emits confirmation notification
    watered = client.patch(f"/api/v1/readings/{r1_id}/watered", headers=headers)
    assert watered.status_code == 200
    assert watered.json()["watered"] is True

    # CSV export check
    csv_resp = client.get(f"/api/v1/plants/{plant['id']}/readings/export", headers=headers)
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    csv_lines = csv_resp.text.strip().splitlines()
    assert len(csv_lines) == 3
    assert "soil_moisture_pct" in csv_lines[0]

    # Notifications check: guardrail_alert + watered_confirmed
    notifs = client.get("/api/v1/notifications", headers=headers).json()
    assert notifs["unread_count"] == 2
    first_id = notifs["items"][0]["id"]
    assert client.patch(f"/api/v1/notifications/{first_id}/read", headers=headers).status_code == 200
    assert client.get("/api/v1/notifications", headers=headers).json()["unread_count"] == 1
    read_all = client.patch("/api/v1/notifications/read-all", headers=headers).json()
    assert read_all["updated_count"] == 1
    assert client.get("/api/v1/notifications", headers=headers).json()["unread_count"] == 0


def test_iot_ingest_with_device_key_and_profile(client: TestClient) -> None:
    headers = _register_and_headers(client, "iot@example.com", "IoT Maker")

    # Profile GET & PUT
    prof = client.put(
        "/api/v1/profile",
        headers=headers,
        json={"city": "Bandung", "country": "Indonesia", "bio": "ESP32 builder"},
    )
    assert prof.status_code == 200
    assert prof.json()["city"] == "Bandung"

    plant = client.post(
        "/api/v1/plants", headers=headers, json={"name": "Pepper", "min_soil_moisture": 30.0}
    ).json()

    key_resp = client.post(f"/api/v1/plants/{plant['id']}/device-key", headers=headers)
    assert key_resp.status_code == 200
    device_key = key_resp.json()["device_api_key"]

    # Missing/invalid key rejected
    assert (
        client.post(
            "/api/v1/iot/ingest",
            json={"soil_moisture_raw": 450, "temperature_c": 29, "air_humidity_pct": 55},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/iot/ingest",
            headers={"X-Device-Key": "gp_invalid_key_123456"},
            json={"soil_moisture_raw": 450, "temperature_c": 29, "air_humidity_pct": 55},
        ).status_code
        == 401
    )

    # Valid raw ADC reading ingested
    ingested = client.post(
        "/api/v1/iot/ingest",
        headers={"X-Device-Key": device_key},
        json={"soil_moisture_raw": 450.0, "temperature_c": 29.0, "air_humidity_pct": 55.0},
    )
    assert ingested.status_code == 201
    body = ingested.json()
    assert body["source"] == "wokwi_iot"
    assert body["plant_id"] == plant["id"]
    assert body["prediction"]["need_water"] is True
    assert body["input"]["soil_moisture_raw"] == 450.0
