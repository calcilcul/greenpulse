"""Greenpulse FastAPI application entrypoint."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

from app.api import auth, health, iot, notifications, plants, profile, readings, settings
from app.core.config import get_settings
from app.db.init_db import init_db
from app.services.inference import get_inference_service

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger(__name__)

app_settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Warm up ML model and initialize PostgreSQL tables + demo account on startup."""
    ml = get_inference_service()
    if ml.is_loaded:
        logger.info("ML model loaded: %s v%s", ml.algorithm, ml.model_version)
    else:
        logger.warning("ML model artifacts not found in %s", app_settings.artifacts_dir)

    try:
        init_db()
    except SQLAlchemyError as exc:
        logger.warning(
            "Database initialization failed on startup (%s). "
            "Ensure PostgreSQL 18 is running, database 'greenpulse' exists in pgAdmin, "
            "and backend/.env has the correct DATABASE_URL.",
            exc,
        )
    yield


app = FastAPI(
    title=app_settings.app_name,
    version=app_settings.app_version,
    description="Smart Watering AI Decision Support System — REST API v1",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=app_settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Root"])
def root() -> dict[str, str]:
    return {
        "service": app_settings.app_name,
        "version": app_settings.app_version,
        "docs": "/docs",
        "health": f"{app_settings.api_v1_prefix}/health",
    }


prefix = app_settings.api_v1_prefix
app.include_router(health.router, prefix=prefix)
app.include_router(auth.router, prefix=prefix)
app.include_router(profile.router, prefix=prefix)
app.include_router(settings.router, prefix=prefix)
app.include_router(plants.router, prefix=prefix)
app.include_router(readings.router, prefix=prefix)
app.include_router(iot.router, prefix=prefix)
app.include_router(notifications.router, prefix=prefix)
