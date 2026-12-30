"""Authentication routes: register, login, 1-click demo, and current user."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import get_default_calibration
from app.core.security import create_access_token, hash_password, verify_password
from app.db.models import User, UserSetting
from app.db.seed import seed_demo_account
from app.db.session import get_db
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserOut

router = APIRouter(prefix="/auth", tags=["Auth"])


def _normalize_email(email: str) -> str:
    return email.strip().lower()


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Register a new user account and initialize default sensor calibration settings."""
    email = _normalize_email(payload.email)
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    dry_val, wet_val = get_default_calibration()
    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        is_demo=False,
    )
    db.add(user)
    db.flush()

    user_settings = UserSetting(
        user_id=user.id,
        dry_soil_value=dry_val,
        wet_soil_value=wet_val,
        decision_sensitivity="balanced",
        default_moisture_threshold=30.0,
    )
    db.add(user_settings)
    db.commit()
    db.refresh(user)

    token = create_access_token(user_id=user.id, email=user.email)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Authenticate an existing user and return a signed JWT access token."""
    email = _normalize_email(payload.email)
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    token = create_access_token(user_id=user.id, email=user.email)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/demo", response_model=TokenResponse)
def demo_login(db: Session = Depends(get_db)) -> TokenResponse:
    """Sign into the pre-seeded Demo Account for zero-friction portfolio walkthroughs."""
    demo_user = seed_demo_account(db)
    token = create_access_token(user_id=demo_user.id, email=demo_user.email)
    return TokenResponse(access_token=token, user=UserOut.model_validate(demo_user))


@router.get("/me", response_model=UserOut)
def read_current_user(current_user: User = Depends(get_current_user)) -> UserOut:
    """Return profile details for the currently authenticated user."""
    return UserOut.model_validate(current_user)
