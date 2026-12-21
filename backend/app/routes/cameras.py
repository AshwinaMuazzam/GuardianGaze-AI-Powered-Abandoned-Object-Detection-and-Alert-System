from __future__ import annotations

import asyncio
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response, StreamingResponse

from app import camera_settings
from app.auth import get_current_user, require_admin, require_video_access
from app.cameras import CameraEntry, CameraError, camera_registry
from app.db.database import SessionLocal
from app.db.models import Location

router = APIRouter(prefix="/cameras", tags=["cameras"])


def _get(camera_id: str) -> CameraEntry:
    entry = camera_registry.get(camera_id)
    if entry is None:
        raise HTTPException(status_code=404, detail=f"Unknown camera '{camera_id}'.")
    return entry


def _require_connected(entry: CameraEntry):
    worker = entry.worker
    if worker is None or not worker.running:
        raise HTTPException(
            status_code=409,
            detail=entry.error or f"{entry.label} is disconnected. Connect it in Settings.",
        )
    return worker


@router.get("", dependencies=[Depends(get_current_user)])
def list_cameras() -> dict:
    """Detected cameras with specs and connection state."""
    return {"cameras": [c.to_dict() for c in camera_registry.list()]}


@router.post("/refresh", dependencies=[Depends(require_admin)])
async def refresh_cameras() -> dict:
    """Re-probe camera indexes (connected cameras are kept)."""
    cameras = await run_in_threadpool(camera_registry.discover)
    await run_in_threadpool(camera_settings.apply_all)
    return {"cameras": [c.to_dict() for c in cameras]}


@router.get("/{camera_id}", dependencies=[Depends(get_current_user)])
def get_camera(camera_id: str) -> dict:
    return _get(camera_id).to_dict()


class CameraSettingsIn(BaseModel):
    """Only the fields that are sent are changed; send null to clear one."""

    display_name: str | None = None
    location_id: int | None = None
    abandon_seconds: float | None = None


@router.patch("/{camera_id}/settings", dependencies=[Depends(require_admin)])
def update_camera_settings(camera_id: str, body: CameraSettingsIn) -> dict:
    """Admin: give a camera a name, an airport location and its own abandonment time."""
    entry = _get(camera_id)
    sent = body.model_fields_set

    name = (body.display_name or "").strip() or None
    if name and len(name) > 120:
        raise HTTPException(status_code=422, detail="Name is too long (120 characters max).")
    if "abandon_seconds" in sent and body.abandon_seconds is not None:
        if not 5 <= body.abandon_seconds <= 3600:
            raise HTTPException(status_code=422, detail="Abandonment time must be between 5 and 3600 seconds.")

    with SessionLocal() as session:
        row = camera_settings.get_or_create_row(session, entry)
        if "display_name" in sent:
            row.display_name = name
        if "location_id" in sent:
            if body.location_id is not None and session.get(Location, body.location_id) is None:
                raise HTTPException(status_code=422, detail="That location does not exist.")
            row.location_id = body.location_id
        if "abandon_seconds" in sent:
            row.abandon_seconds = body.abandon_seconds
        session.commit()
    camera_settings.apply_all()
    return entry.to_dict()


@router.post("/{camera_id}/connect", dependencies=[Depends(require_admin)])
async def connect_camera(camera_id: str) -> dict:
    _get(camera_id)
    try:
        entry = await run_in_threadpool(camera_registry.connect, camera_id)
    except CameraError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return entry.to_dict()


@router.post("/{camera_id}/disconnect", dependencies=[Depends(require_admin)])
async def disconnect_camera(camera_id: str) -> dict:
    _get(camera_id)
    entry = await run_in_threadpool(camera_registry.disconnect, camera_id)
    return entry.to_dict()


@router.get("/{camera_id}/snapshot", dependencies=[Depends(require_video_access)])
def camera_snapshot(camera_id: str) -> Response:
    """Latest annotated frame as a single JPEG (used for preview thumbnails)."""
    worker = _require_connected(_get(camera_id))
    _, jpeg = worker.latest()
    if jpeg is None:
        raise HTTPException(status_code=503, detail="Camera is starting — no frame yet.")
    return Response(
        content=jpeg,
        media_type="image/jpeg",
        headers={"Cache-Control": "no-store"},
    )


async def _mjpeg(entry: CameraEntry) -> AsyncGenerator[bytes, None]:
    last_seq = -1
    while True:
        worker = entry.worker
        if worker is None or not worker.running:
            return  # camera disconnected: end the stream
        seq, jpeg = worker.latest()
        if jpeg is not None and seq != last_seq:
            last_seq = seq
            yield (
                b"--frame\r\nContent-Type: image/jpeg\r\n"
                + f"Content-Length: {len(jpeg)}\r\n\r\n".encode("ascii")
                + jpeg
                + b"\r\n"
            )
        await asyncio.sleep(0.03)


@router.get("/{camera_id}/stream", dependencies=[Depends(require_video_access)])
def camera_stream(camera_id: str) -> StreamingResponse:
    """MJPEG feed with YOLOv8 tracking and abandonment coloring."""
    entry = _get(camera_id)
    _require_connected(entry)
    return StreamingResponse(
        _mjpeg(entry),
        media_type="multipart/x-mixed-replace; boundary=frame",
        headers={
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
            "X-Camera-Id": entry.id,
            "X-Camera-Index": str(entry.index),
        },
    )
