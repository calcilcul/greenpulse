"""Health and readiness probe endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.health import HealthResponse
from app.services.inference import get_inference_service

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    """Check database connectivity and loaded ML inference model status."""
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        db_status = "disconnected"

    ml = get_inference_service()
    return HealthResponse(
        status="ok" if db_status == "connected" else "degraded",
        model_loaded=ml.is_loaded,
        model_version=ml.model_version,
        algorithm=ml.algorithm,
        database=db_status,
    )
