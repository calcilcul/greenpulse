"""User profile endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.models import User
from app.db.session import get_db
from app.schemas.profile import ProfileOut, ProfileUpdateRequest

router = APIRouter(prefix="/profile", tags=["Profile"])


@router.get("", response_model=ProfileOut)
def get_profile(current_user: User = Depends(get_current_user)) -> ProfileOut:
    """Return profile details for the authenticated user."""
    return ProfileOut.model_validate(current_user)


@router.put("", response_model=ProfileOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileOut:
    """Update editable user profile fields."""
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
        if field == "name" and value:
            current_user.name = value
        elif field != "name":
            setattr(current_user, field, value if value != "" else None)

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return ProfileOut.model_validate(current_user)
