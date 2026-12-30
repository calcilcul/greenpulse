"""Application settings loaded from backend/.env and ML artifact metadata."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = BACKEND_DIR.parent
ENV_FILE = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    """Central runtime configuration for Greenpulse API."""

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Greenpulse API"
    app_version: str = "2.0.0"
    api_v1_prefix: str = "/api/v1"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/greenpulse"
    jwt_secret_key: str = "dev-insecure-secret-change-in-production-32bytes"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    seed_demo_on_startup: bool = True

    @property
    def sqlalchemy_database_url(self) -> str:
        """Normalize Postgres URLs (postgres://, postgresql://) to psycopg v3 driver."""
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://") :]
        if url.startswith("postgresql://") and "+psycopg" not in url:
            return "postgresql+psycopg://" + url[len("postgresql://") :]
        return url

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins cleanly."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def artifacts_dir(self) -> Path:
        """Location of versioned ML artifacts exported in Phase 1."""
        return REPO_ROOT / "ml" / "artifacts"

    @property
    def model_path(self) -> Path:
        return self.artifacts_dir / "greenpulse_model.joblib"

    @property
    def metadata_path(self) -> Path:
        return self.artifacts_dir / "model_metadata.json"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Cached settings singleton."""
    return Settings()


def load_model_metadata_safe(settings: Settings | None = None) -> dict[str, Any] | None:
    """Read ml/artifacts/model_metadata.json without raising if missing."""
    cfg = settings or get_settings()
    if not cfg.metadata_path.is_file():
        return None
    return json.loads(cfg.metadata_path.read_text(encoding="utf-8"))


def get_default_calibration(settings: Settings | None = None) -> tuple[float, float]:
    """Return recommended (dry_soil_value, wet_soil_value) from model metadata."""
    meta = load_model_metadata_safe(settings)
    if meta:
        cal = meta.get("dataset_info", {}).get("recommended_calibration", {})
        dry = cal.get("dry_soil_value")
        wet = cal.get("wet_soil_value")
        if dry is not None and wet is not None and float(dry) != float(wet):
            return float(dry), float(wet)
    return 320.0, 980.0
