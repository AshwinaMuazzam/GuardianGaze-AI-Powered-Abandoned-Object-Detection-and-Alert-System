"""Admin-only user management (create officers, disable, reset password)."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, field_validator
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import require_admin
from app.db.database import get_session
from app.db.models import ROLE_ADMIN, User
from app.db.security import hash_password

router = APIRouter(prefix="/users", tags=["users"], dependencies=[Depends(require_admin)])

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_MIN_PASSWORD = 8


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime
    last_login_at: datetime | None = None


class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role: Literal["admin", "officer"] = "officer"

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        v = v.strip().lower()
        if not _EMAIL.match(v):
            raise ValueError("Enter a valid email address.")
        return v

    @field_validator("password")
    @classmethod
    def _password(cls, v: str) -> str:
        if len(v) < _MIN_PASSWORD:
            raise ValueError(f"Password must be at least {_MIN_PASSWORD} characters.")
        return v


class UserUpdate(BaseModel):
    name: str | None = None
    role: Literal["admin", "officer"] | None = None
    is_active: bool | None = None


class PasswordReset(BaseModel):
    new_password: str

    @field_validator("new_password")
    @classmethod
    def _password(cls, v: str) -> str:
        if len(v) < _MIN_PASSWORD:
            raise ValueError(f"Password must be at least {_MIN_PASSWORD} characters.")
        return v


def _active_admin_count(session: Session) -> int:
    return session.scalar(
        select(func.count()).select_from(User).where(User.role == ROLE_ADMIN, User.is_active.is_(True))
    ) or 0


@router.get("", response_model=list[UserOut])
def list_users(session: Session = Depends(get_session)) -> list[User]:
    return list(session.scalars(select(User).order_by(User.created_at)))


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(body: UserCreate, session: Session = Depends(get_session)) -> User:
    if session.scalar(select(User).where(User.email == body.email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "A user with this email already exists.")
    user = User(
        name=body.name.strip() or body.email,
        email=body.email,
        password_hash=hash_password(body.password),
        role=body.role,
    )
    session.add(user)
    session.commit()
    return user


@router.patch("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    body: UserUpdate,
    session: Session = Depends(get_session),
    admin: User = Depends(require_admin),
) -> User:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")

    losing_admin = user.role == ROLE_ADMIN and (
        body.role == "officer" or body.is_active is False
    )
    if losing_admin:
        if user.id == admin.id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't disable or demote your own account.")
        if _active_admin_count(session) <= 1:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "At least one active admin is required.")

    if body.name is not None:
        user.name = body.name.strip() or user.name
    if body.role is not None:
        user.role = body.role
    if body.is_active is not None:
        user.is_active = body.is_active
    session.commit()
    return user


@router.post("/{user_id}/reset-password", status_code=status.HTTP_204_NO_CONTENT)
def reset_password(user_id: int, body: PasswordReset, session: Session = Depends(get_session)) -> None:
    user = session.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found.")
    user.password_hash = hash_password(body.new_password)
    session.commit()
