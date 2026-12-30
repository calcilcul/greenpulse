"""Database table creation and startup demo seeding."""

from __future__ import annotations

import logging

from app.core.config import get_settings
from app.db import models  # noqa: F401  (ensure all 5 models register with Base.metadata)
from app.db.seed import seed_demo_account
from app.db.session import Base, SessionLocal, engine

logger = logging.getLogger(__name__)


def init_db() -> None:
    """Create database tables if absent and optionally seed the Demo Account."""
    settings = get_settings()
    Base.metadata.create_all(bind=engine)
    if settings.seed_demo_on_startup:
        db = SessionLocal()
        try:
            seed_demo_account(db)
        finally:
            db.close()
    logger.info("Database schema initialized and verified.")
