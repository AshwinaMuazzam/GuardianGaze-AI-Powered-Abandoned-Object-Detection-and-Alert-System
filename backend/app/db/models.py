"""Tables for GuardianGaze.

users         - admins and security officers (login accounts)
locations     - airport areas, e.g. "Terminal 1 - Gate A"
cameras       - camera records, each tied to a location, with its own threshold
alerts        - every abandoned-object alert (history + current status)
alert_actions - who changed an alert's status and when (audit trail)
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import TypeDecorator

from app.db.database import Base

ROLE_ADMIN = "admin"
ROLE_OFFICER = "officer"

STATUS_OPEN = "open"
STATUS_INVESTIGATING = "under_investigation"
STATUS_RESOLVED = "resolved"
STATUS_FALSE_ALARM = "false_alarm"


class UTCDateTime(TypeDecorator):
    """Always returns timezone-aware UTC datetimes (SQLite stores them without a zone)."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value, dialect):  # noqa: ANN001
        if value is not None and value.tzinfo is not None:
            return value.astimezone(timezone.utc)
        return value

    def process_result_value(self, value, dialect):  # noqa: ANN001
        if value is not None and value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _new_id() -> str:
    return uuid.uuid4().hex


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('admin', 'officer')", name="ck_users_role"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    # Never the plain password: a bcrypt hash.
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default=ROLE_OFFICER)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=_now)
    last_login_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)


class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=_now)

    cameras: Mapped[list["Camera"]] = relationship(back_populates="location")


class Camera(Base):
    __tablename__ = "cameras"

    # Same ids the backend already uses: "camera01", "camera02", ...
    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    # Device name as detected (e.g. "HP TrueVision HD Camera").
    name: Mapped[str] = mapped_column(String(120))
    # Name chosen by the admin (e.g. "Gate A - Left"). Shown everywhere when set.
    display_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    location_id: Mapped[int | None] = mapped_column(
        ForeignKey("locations.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # Per-camera abandonment threshold. NULL = use ABANDON_SECONDS from .env.
    abandon_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=_now)

    location: Mapped[Location | None] = relationship(back_populates="cameras")


class Alert(Base):
    __tablename__ = "alerts"
    __table_args__ = (
        CheckConstraint(
            "status IN ('open', 'under_investigation', 'resolved', 'false_alarm')",
            name="ck_alerts_status",
        ),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=_new_id)
    camera_id: Mapped[str | None] = mapped_column(
        ForeignKey("cameras.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # Copies kept on the alert so history stays correct if a camera is renamed/moved.
    camera_name: Mapped[str] = mapped_column(String(120))
    location_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    object_label: Mapped[str] = mapped_column(String(40))
    track_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    unattended_seconds: Mapped[float | None] = mapped_column(Float, nullable=True)
    # File path of the scene snapshot (the image itself is stored on disk).
    snapshot_path: Mapped[str | None] = mapped_column(String(255), nullable=True)

    status: Mapped[str] = mapped_column(String(30), default=STATUS_OPEN, index=True)
    is_test: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=_now, index=True)

    handled_by_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    # When an officer first acted on it (used for the response-time report).
    first_response_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)
    closed_at: Mapped[datetime | None] = mapped_column(UTCDateTime(), nullable=True)

    handled_by: Mapped[User | None] = relationship()
    actions: Mapped[list["AlertAction"]] = relationship(
        back_populates="alert", cascade="all, delete-orphan", order_by="AlertAction.created_at"
    )


class AlertAction(Base):
    """One row per status change, so every decision is on record."""

    __tablename__ = "alert_actions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    alert_id: Mapped[str] = mapped_column(
        ForeignKey("alerts.id", ondelete="CASCADE"), index=True
    )
    user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    from_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    to_status: Mapped[str] = mapped_column(String(30))
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime(), default=_now)

    alert: Mapped[Alert] = relationship(back_populates="actions")
    user: Mapped[User | None] = relationship()
