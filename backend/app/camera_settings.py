"""Applies the admin's camera settings (name, location, threshold) to the live cameras."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.cameras import CameraEntry, camera_registry
from app.db.database import SessionLocal
from app.db.models import Camera


def apply_all() -> None:
    """Copy saved settings from the database onto every detected camera."""
    with SessionLocal() as session:
        rows = {
            c.id: c
            for c in session.scalars(select(Camera).options(selectinload(Camera.location)))
        }
    for entry in camera_registry.list():
        row = rows.get(entry.id)
        entry.custom_name = row.display_name if row else None
        entry.location_id = row.location_id if row else None
        entry.location_name = row.location.name if row and row.location else None
        entry.abandon_seconds = row.abandon_seconds if row else None


def get_or_create_row(session: Session, entry: CameraEntry) -> Camera:
    row = session.get(Camera, entry.id)
    if row is None:
        row = Camera(id=entry.id, name=entry.default_name)
        session.add(row)
        session.flush()
    else:
        row.name = entry.default_name
    return row
