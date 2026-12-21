"""Saves alerts (and their snapshot images) and pushes them to dashboards."""

from __future__ import annotations

import logging
from pathlib import Path

from app.alerts import alert_hub
from app.config import settings
from app.db.database import SessionLocal
from app.db.models import Alert, Camera

log = logging.getLogger("guardiangaze.alerts")

_DEFAULT_DIR = Path(__file__).resolve().parent.parent / "snapshots"


def snapshot_dir() -> Path:
    path = Path(settings.snapshot_dir).expanduser() if settings.snapshot_dir else _DEFAULT_DIR
    path.mkdir(parents=True, exist_ok=True)
    return path


def snapshot_file(alert: Alert) -> Path | None:
    """Full path of an alert's snapshot, or None. Only the file name is stored."""
    if not alert.snapshot_path:
        return None
    path = snapshot_dir() / Path(alert.snapshot_path).name
    return path if path.is_file() else None


def record_and_publish(
    *,
    camera_id: str,
    camera_name: str,
    object_label: str,
    track_id: int,
    unattended_seconds: float | None,
    jpeg: bytes | None,
    is_test: bool = False,
) -> dict:
    """Store the alert, then push it to connected dashboards.

    A database problem must never stop detection, so on failure the alert is still
    pushed (just not saved).
    """
    alert_id: str | None = None
    location_name: str | None = None
    has_snapshot = False
    try:
        with SessionLocal() as session:
            camera = session.get(Camera, camera_id)
            if camera is None:
                camera = Camera(id=camera_id, name=camera_name)
                session.add(camera)
                session.flush()
            location_name = camera.location.name if camera.location else None

            alert = Alert(
                camera_id=camera.id,
                camera_name=camera_name,
                location_name=location_name,
                object_label=object_label,
                track_id=track_id,
                unattended_seconds=unattended_seconds,
                is_test=is_test,
            )
            session.add(alert)
            session.flush()

            if jpeg:
                try:
                    filename = f"{alert.id}.jpg"
                    (snapshot_dir() / filename).write_bytes(jpeg)
                    alert.snapshot_path = filename
                    has_snapshot = True
                except OSError:
                    log.exception("Could not save snapshot for alert %s", alert.id)

            session.commit()
            alert_id = alert.id
    except Exception:
        log.exception("Could not save alert to the database; sending it anyway.")

    return alert_hub.publish_abandoned(
        camera_id=camera_id,
        camera_name=camera_name,
        object_label=object_label,
        track_id=track_id,
        test=is_test,
        alert_id=alert_id,
        unattended_seconds=unattended_seconds,
        location_name=location_name,
        has_snapshot=has_snapshot,
    )
