"""Phase 6 automated tests: ML feature-order contract, calibration, VPD, sensitivity presets, isolation, and demo seed backfill."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.models import Plant
from app.db.seed import DEMO_PLANT_PHOTOS, seed_demo_account
from app.db.session import Base, create_db_engine, get_db
from app.main import app
from app.services.calibration import pct_to_raw, raw_to_pct
from app.services.inference import get_inference_service
from app.services.vpd import calculate_vpd


@pytest.fixture()
def test_db_session_factory(tmp_path: Path):
    db_file = tmp_path / "test_greenpulse_p6.db"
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
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


def test_ml_artifact_and_feature_order_contract() -> None:
    model_path = REPO_ROOT / "ml" / "artifacts" / "greenpulse_model.joblib"
    metadata_path = REPO_ROOT / "ml" / "artifacts" / "model_metadata.json"
    assert model_path.is_file()
    assert metadata_path.is_file()

    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    expected_features = ["Soil Moisture", "Temperature", "Air Humidity"]

    service = get_inference_service()
    assert service.is_loaded is True
    assert service.algorithm == "LogisticRegression"
    assert service.feature_order == expected_features
    assert metadata["feature_order"] == expected_features
    assert metadata["default_thresholds"] == {
        "conservative": 0.35,
        "balanced": 0.5,
        "aggressive": 0.65,
    }
    assert list(service.model.feature_names_in_) == expected_features  # type: ignore[union-attr]

    dry = service.evaluate(
        soil_moisture_pct=20.0,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
    )
    wet = service.evaluate(
        soil_moisture_pct=85.0,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
    )
    assert dry["prediction"]["ml_probability"] > 0.90
    assert wet["prediction"]["ml_probability"] < 0.10


def test_calibration_bidirectional_and_inverted_polarity() -> None:
    # Standard Mendeley polarity (wet > dry)
    assert pct_to_raw(0.0, 320.0, 980.0) == pytest.approx(320.0)
    assert pct_to_raw(50.0, 320.0, 980.0) == pytest.approx(650.0)
    assert pct_to_raw(100.0, 320.0, 980.0) == pytest.approx(980.0)
    assert pct_to_raw(-15.0, 320.0, 980.0) == pytest.approx(320.0)
    assert pct_to_raw(140.0, 320.0, 980.0) == pytest.approx(980.0)

    assert raw_to_pct(320.0, 320.0, 980.0) == pytest.approx(0.0)
    assert raw_to_pct(650.0, 320.0, 980.0) == pytest.approx(50.0)
    assert raw_to_pct(980.0, 320.0, 980.0) == pytest.approx(100.0)
    assert raw_to_pct(100.0, 320.0, 980.0) == pytest.approx(0.0)
    assert raw_to_pct(1200.0, 320.0, 980.0) == pytest.approx(100.0)

    # Inverted ESP32 capacitive ADC polarity (dry > wet)
    assert pct_to_raw(0.0, 3200.0, 1200.0) == pytest.approx(3200.0)
    assert pct_to_raw(50.0, 3200.0, 1200.0) == pytest.approx(2200.0)
    assert pct_to_raw(100.0, 3200.0, 1200.0) == pytest.approx(1200.0)
    for sample_pct in (0.0, 17.5, 42.0, 73.2, 100.0):
        raw = pct_to_raw(sample_pct, 3200.0, 1200.0)
        assert raw_to_pct(raw, 3200.0, 1200.0) == pytest.approx(sample_pct)

    # Equal anchors must fail loudly
    with pytest.raises(ValueError):
        pct_to_raw(50.0, 500.0, 500.0)
    with pytest.raises(ValueError):
        raw_to_pct(500.0, 500.0, 500.0)


def test_vpd_tetens_zones_and_clamping() -> None:
    low = calculate_vpd(20.0, 90.0)
    assert low["vpd_status"] == "Low"
    assert low["vpd_kpa"] < 0.4

    optimal = calculate_vpd(24.0, 65.0)
    assert optimal["vpd_status"] == "Optimal"
    assert 0.4 <= optimal["vpd_kpa"] <= 1.2

    high = calculate_vpd(34.0, 35.0)
    assert high["vpd_status"] == "High"
    assert high["vpd_kpa"] > 1.2

    clamped = calculate_vpd(25.0, 120.0)
    assert clamped["vpd_kpa"] == 0.0
    assert clamped["vpd_status"] == "Low"


def test_sensitivity_presets_and_guardrail_override() -> None:
    service = get_inference_service()

    # Around 55.5% moisture: ML probability sits inside [0.35, 0.50)
    cons_low = service.evaluate(
        soil_moisture_pct=55.5,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
        decision_sensitivity="conservative",
        min_soil_moisture=20.0,
    )
    bal_low = service.evaluate(
        soil_moisture_pct=55.5,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
        decision_sensitivity="balanced",
        min_soil_moisture=20.0,
    )
    agg_low = service.evaluate(
        soil_moisture_pct=55.5,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
        decision_sensitivity="aggressive",
        min_soil_moisture=20.0,
    )
    p_low = cons_low["prediction"]["ml_probability"]
    assert 0.35 <= p_low < 0.50
    assert cons_low["prediction"]["need_water"] is True
    assert bal_low["prediction"]["need_water"] is False
    assert agg_low["prediction"]["need_water"] is False

    # Around 54.0% moisture: ML probability sits inside [0.50, 0.65)
    cons_mid = service.evaluate(
        soil_moisture_pct=54.0,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
        decision_sensitivity="conservative",
        min_soil_moisture=20.0,
    )
    bal_mid = service.evaluate(
        soil_moisture_pct=54.0,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
        decision_sensitivity="balanced",
        min_soil_moisture=20.0,
    )
    agg_mid = service.evaluate(
        soil_moisture_pct=54.0,
        soil_moisture_raw=None,
        temperature_c=28.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
        decision_sensitivity="aggressive",
        min_soil_moisture=20.0,
    )
    p_mid = bal_mid["prediction"]["ml_probability"]
    assert 0.50 <= p_mid < 0.65
    assert cons_mid["prediction"]["need_water"] is True
    assert bal_mid["prediction"]["need_water"] is True
    assert agg_mid["prediction"]["need_water"] is False

    # Emergency Guardrail overrides healthy ML output transparently
    override = service.evaluate(
        soil_moisture_pct=70.0,
        soil_moisture_raw=None,
        temperature_c=25.0,
        air_humidity_pct=60.0,
        dry_soil_value=320.0,
        wet_soil_value=980.0,
        decision_sensitivity="balanced",
        min_soil_moisture=75.0,
    )
    assert override["prediction"]["ml_probability"] < 0.10
    assert override["prediction"]["need_water"] is True
    assert override["prediction"]["guardrail_triggered"] is True
    assert override["prediction"]["decision_source"] == "emergency_guardrail"


def test_cross_user_isolation_readings_and_notifications(client: TestClient) -> None:
    h1 = _register_and_headers(client, "iso1@example.com", "User One")
    h2 = _register_and_headers(client, "iso2@example.com", "User Two")

    plant = client.post(
        "/api/v1/plants",
        headers=h1,
        json={"name": "Thyme", "min_soil_moisture": 30.0},
    ).json()
    reading = client.post(
        f"/api/v1/plants/{plant['id']}/readings",
        headers=h1,
        json={"soil_moisture_pct": 22.0, "temperature_c": 29.0, "air_humidity_pct": 50.0, "source": "manual"},
    ).json()

    notifs = client.get("/api/v1/notifications", headers=h1).json()
    assert notifs["unread_count"] >= 1
    notif_id = notifs["items"][0]["id"]

    # User 2 must receive 404 across all User 1 resources
    assert client.get(f"/api/v1/plants/{plant['id']}/readings", headers=h2).status_code == 404
    assert (
        client.post(
            f"/api/v1/plants/{plant['id']}/readings",
            headers=h2,
            json={"soil_moisture_pct": 50.0, "temperature_c": 25.0, "air_humidity_pct": 60.0, "source": "manual"},
        ).status_code
        == 404
    )
    assert client.patch(f"/api/v1/readings/{reading['id']}/watered", headers=h2).status_code == 404
    assert client.patch(f"/api/v1/notifications/{notif_id}/read", headers=h2).status_code == 404


def test_demo_seed_populates_and_backfills_plant_photos(test_db_session_factory) -> None:
    _, TestingSessionLocal = test_db_session_factory
    with TestingSessionLocal() as db:
        demo_user = seed_demo_account(db)
        plants = db.scalars(select(Plant).where(Plant.user_id == demo_user.id)).all()
        assert len(plants) == 3
        for p in plants:
            assert p.name in DEMO_PLANT_PHOTOS
            assert p.photo_url is not None and p.photo_url.startswith("https://")

        # Simulate older database seed missing a photo_url
        target = plants[0]
        expected_url = DEMO_PLANT_PHOTOS[target.name]
        target.photo_url = None
        db.commit()

        # Re-running seed_demo_account must backfill cleanly
        seed_demo_account(db)
        db.refresh(target)
        assert target.photo_url == expected_url
