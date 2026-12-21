from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app import alert_store
from app.alerts import alert_hub
from app.auth import get_current_user, require_admin, verify_ticket
from app.cameras import camera_registry
from app.db.database import get_session
from app.db.models import (
    STATUS_FALSE_ALARM,
    STATUS_INVESTIGATING,
    STATUS_OPEN,
    STATUS_RESOLVED,
    Alert,
    AlertAction,
    User,
)

router = APIRouter(tags=["alerts"])

AlertStatus = Literal["open", "under_investigation", "resolved", "false_alarm"]
_ALL_STATUSES = [STATUS_OPEN, STATUS_INVESTIGATING, STATUS_RESOLVED, STATUS_FALSE_ALARM]
_CLOSED = {STATUS_RESOLVED, STATUS_FALSE_ALARM}


# ------------------------------------------------------------------ live push


@router.websocket("/ws/alerts")
async def alerts_socket(websocket: WebSocket, ticket: str | None = Query(None)) -> None:
    """Pushes `abandoned_object` events once per bag transition to abandoned.

    Needs a ticket (POST /auth/ticket with scope "alerts")."""
    if not verify_ticket(ticket, "alerts"):
        await websocket.close(code=4401)
        return
    await websocket.accept()
    queue = alert_hub.subscribe()

    async def push() -> None:
        while True:
            await websocket.send_json(await queue.get())

    async def listen() -> None:
        # Clients may send pings; we only read to notice disconnects.
        while True:
            await websocket.receive_text()

    tasks = [asyncio.create_task(push()), asyncio.create_task(listen())]
    try:
        await websocket.send_json({"type": "hello"})
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    except WebSocketDisconnect:
        pass
    finally:
        for task in tasks:
            task.cancel()
        alert_hub.unsubscribe(queue)


@router.get("/alerts/recent", dependencies=[Depends(get_current_user)])
def recent_alerts() -> dict:
    """Last 50 alerts since the backend started (in memory only)."""
    return {"alerts": alert_hub.recent()}


@router.post("/alerts/test", dependencies=[Depends(require_admin)])
def test_alert(camera_id: str = "camera01") -> dict:
    """Admin tool: creates a fake abandoned-object alert (marked TEST) in the history."""
    entry = camera_registry.get(camera_id)
    if entry is None:
        raise HTTPException(status_code=404, detail=f"Unknown camera '{camera_id}'.")
    jpeg = None
    if entry.worker is not None and entry.worker.running:
        _, jpeg = entry.worker.latest()
    return alert_store.record_and_publish(
        camera_id=entry.id,
        camera_name=entry.name,
        object_label="backpack",
        track_id=0,
        unattended_seconds=None,
        jpeg=jpeg,
        is_test=True,
    )


# -------------------------------------------------------------------- history


class ActionOut(BaseModel):
    id: int
    user_name: str | None
    from_status: str | None
    to_status: str
    note: str | None
    created_at: datetime


class AlertOut(BaseModel):
    id: str
    camera_id: str | None
    camera_name: str
    location_name: str | None
    object_label: str
    track_id: int | None
    unattended_seconds: float | None
    has_snapshot: bool
    status: str
    is_test: bool
    created_at: datetime
    handled_by_name: str | None
    first_response_at: datetime | None
    closed_at: datetime | None
    actions: list[ActionOut] = []


class AlertList(BaseModel):
    alerts: list[AlertOut]
    total: int
    counts: dict[str, int]


class StatusChange(BaseModel):
    status: AlertStatus
    note: str | None = None


def _out(alert: Alert, with_actions: bool = False) -> AlertOut:
    actions: list[ActionOut] = []
    if with_actions:
        actions = [
            ActionOut(
                id=a.id,
                user_name=a.user.name if a.user else None,
                from_status=a.from_status,
                to_status=a.to_status,
                note=a.note,
                created_at=a.created_at,
            )
            for a in alert.actions
        ]
    return AlertOut(
        id=alert.id,
        camera_id=alert.camera_id,
        camera_name=alert.camera_name,
        location_name=alert.location_name,
        object_label=alert.object_label,
        track_id=alert.track_id,
        unattended_seconds=alert.unattended_seconds,
        has_snapshot=alert_store.snapshot_file(alert) is not None,
        status=alert.status,
        is_test=alert.is_test,
        created_at=alert.created_at,
        handled_by_name=alert.handled_by.name if alert.handled_by else None,
        first_response_at=alert.first_response_at,
        closed_at=alert.closed_at,
        actions=actions,
    )


def _get_alert(session: Session, alert_id: str) -> Alert:
    alert = session.scalar(
        select(Alert)
        .where(Alert.id == alert_id)
        .options(selectinload(Alert.actions).selectinload(AlertAction.user))
    )
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    return alert


@router.get("/alerts", response_model=AlertList)
def list_alerts(
    status: AlertStatus | None = None,
    camera_id: str | None = None,
    include_test: bool = True,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_session),
    _user: User = Depends(get_current_user),
) -> AlertList:
    """Alert history, newest first. Available to admins and officers."""
    base = select(Alert)
    count_base = select(Alert.status, func.count()).group_by(Alert.status)
    if camera_id:
        base = base.where(Alert.camera_id == camera_id)
        count_base = count_base.where(Alert.camera_id == camera_id)
    if not include_test:
        base = base.where(Alert.is_test.is_(False))
        count_base = count_base.where(Alert.is_test.is_(False))

    counts = {s: 0 for s in _ALL_STATUSES}
    for st, n in session.execute(count_base):
        counts[st] = n

    query = base.where(Alert.status == status) if status else base
    total = session.scalar(select(func.count()).select_from(query.subquery())) or 0
    rows = session.scalars(query.order_by(Alert.created_at.desc()).limit(limit).offset(offset))
    return AlertList(alerts=[_out(a) for a in rows], total=total, counts=counts)


@router.get("/alerts/{alert_id}", response_model=AlertOut)
def get_alert(
    alert_id: str,
    session: Session = Depends(get_session),
    _user: User = Depends(get_current_user),
) -> AlertOut:
    return _out(_get_alert(session, alert_id), with_actions=True)


@router.get("/alerts/{alert_id}/snapshot")
def alert_snapshot(
    alert_id: str,
    session: Session = Depends(get_session),
    _user: User = Depends(get_current_user),
) -> FileResponse:
    alert = _get_alert(session, alert_id)
    path = alert_store.snapshot_file(alert)
    if path is None:
        raise HTTPException(status_code=404, detail="No snapshot for this alert.")
    return FileResponse(path, media_type="image/jpeg", headers={"Cache-Control": "private, max-age=3600"})


@router.patch("/alerts/{alert_id}/status", response_model=AlertOut)
def change_status(
    alert_id: str,
    body: StatusChange,
    session: Session = Depends(get_session),
    user: User = Depends(get_current_user),
) -> AlertOut:
    """Mark an alert Under Investigation / Resolved / False Alarm (or reopen it)."""
    alert = _get_alert(session, alert_id)
    if body.status == alert.status:
        raise HTTPException(status_code=400, detail="The alert already has this status.")

    now = datetime.now(timezone.utc)
    session.add(
        AlertAction(
            alert_id=alert.id,
            user_id=user.id,
            from_status=alert.status,
            to_status=body.status,
            note=(body.note or "").strip() or None,
            created_at=now,
        )
    )
    alert.status = body.status
    alert.handled_by_id = user.id
    if alert.first_response_at is None and body.status != STATUS_OPEN:
        alert.first_response_at = now  # used for the response-time report
    alert.closed_at = now if body.status in _CLOSED else None
    session.commit()
    session.expire_all()
    return _out(_get_alert(session, alert_id), with_actions=True)
