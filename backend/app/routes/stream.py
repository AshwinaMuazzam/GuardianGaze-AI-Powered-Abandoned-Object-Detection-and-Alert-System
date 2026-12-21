from __future__ import annotations

from fastapi import APIRouter, HTTPException

router = APIRouter(tags=["stream"])


@router.get("/stream", deprecated=True)
def legacy_stream() -> None:
    """Removed: video now needs a login. Use /cameras/{id}/stream with a ticket."""
    raise HTTPException(status_code=410, detail="This address was removed. Open the camera from the dashboard.")
