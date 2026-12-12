from datetime import datetime, timedelta, timezone
from typing import Optional
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    generate_reset_token,
    hash_password,
    hash_reset_token,
    verify_password,
)
from app.database import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.user import UserProfileUpdateRequest

bearer_scheme = HTTPBearer(auto_error=False)


def normalize_email(email: str) -> str:
    return email.strip().lower()


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    stmt = select(User).where(User.email == normalize_email(email))
    return db.execute(stmt).scalar_one_or_none()


def register_user(db: Session, payload: RegisterRequest) -> tuple[User, str]:
    """Create a new user account with hashed credentials and return (user, token)."""
    normalized_email = normalize_email(payload.email)
    if get_user_by_email(db, normalized_email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = User(
        name=payload.name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id))
    return user, token


def authenticate_user(db: Session, payload: LoginRequest) -> tuple[User, str]:
    """Validate user credentials and issue a signed JWT access token."""
    user = get_user_by_email(db, payload.email)
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email address or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(subject=str(user.id))
    return user, token


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """FastAPI dependency enforcing valid JWT authentication."""
    auth_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication credentials are missing, invalid, or expired.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if not credentials or credentials.scheme.lower() != "bearer":
        raise auth_error

    payload = decode_access_token(credentials.credentials)
    if not payload or not payload.get("sub"):
        raise auth_error

    try:
        user_id = uuid.UUID(str(payload["sub"]))
    except ValueError as exc:
        raise auth_error from exc

    user = db.get(User, user_id)
    if not user:
        raise auth_error

    return user


def update_user_profile(
    db: Session, user: User, payload: UserProfileUpdateRequest
) -> User:
    """Update editable profile and default studio preferences for the current user."""
    if payload.email is not None:
        normalized_email = normalize_email(payload.email)
        if normalized_email != user.email:
            existing = get_user_by_email(db, normalized_email)
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="That email address is already linked to another account.",
                )
            user.email = normalized_email

    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.location is not None:
        user.location = payload.location.strip() or None
    if payload.default_style is not None:
        user.default_style = payload.default_style.strip()
    if payload.default_budget is not None:
        user.default_budget = payload.default_budget.strip()

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def change_user_password(
    db: Session, user: User, current_password: str, new_password: str
) -> None:
    """Verify current password and persist a fresh bcrypt hash."""
    if not verify_password(current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    user.password_hash = hash_password(new_password)
    db.add(user)
    db.commit()


def create_password_reset(db: Session, email: str) -> Optional[str]:
    """Generate a time-limited reset token if the email exists; returns raw token in debug mode."""
    settings = get_settings()
    user = get_user_by_email(db, email)
    if not user:
        return None

    raw_token = generate_reset_token()
    user.reset_token_hash = hash_reset_token(raw_token)
    user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
    db.add(user)
    db.commit()

    return raw_token if settings.DEBUG else None


def reset_password_with_token(db: Session, token: str, new_password: str) -> None:
    """Validate password reset token, update password hash, and invalidate token."""
    token_hash = hash_reset_token(token.strip())
    stmt = select(User).where(User.reset_token_hash == token_hash)
    user = db.execute(stmt).scalar_one_or_none()

    now = datetime.now(timezone.utc)
    expires_at = user.reset_token_expires_at if user else None
    if expires_at is not None and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if not user or not expires_at or expires_at < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token is invalid or has expired.",
        )

    user.password_hash = hash_password(new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    db.add(user)
    db.commit()
