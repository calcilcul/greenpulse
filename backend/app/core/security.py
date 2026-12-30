"""Password hashing (Argon2), JWT access tokens, and IoT device API keys."""

from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from pwdlib import PasswordHash

from app.core.config import get_settings

password_hasher = PasswordHash.recommended()


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2."""
    return password_hasher.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a stored Argon2 hash."""
    return password_hasher.verify(plain_password, hashed_password)


def create_access_token(
    user_id: int,
    email: str,
    expires_minutes: int | None = None,
) -> str:
    """Create a signed HS256 JWT access token with UTC iat/exp claims."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire_delta = timedelta(
        minutes=expires_minutes if expires_minutes is not None else settings.access_token_expire_minutes
    )
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int((now + expire_delta).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate a signed JWT access token."""
    settings = get_settings()
    return jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[settings.jwt_algorithm],
    )


def hash_device_key(plain_key: str) -> str:
    """Compute SHA-256 hex digest for a high-entropy random IoT device key."""
    return hashlib.sha256(plain_key.encode("utf-8")).hexdigest()


def generate_device_key() -> tuple[str, str, str]:
    """Generate a new per-plant IoT key -> (plain_key, prefix, sha256_hash)."""
    plain_key = f"gp_{secrets.token_urlsafe(24)}"
    prefix = plain_key[:8]
    return plain_key, prefix, hash_device_key(plain_key)


def verify_device_key(plain_key: str, stored_hash: str) -> bool:
    """Constant-time verification for IoT device API keys."""
    return hmac.compare_digest(hash_device_key(plain_key), stored_hash)
