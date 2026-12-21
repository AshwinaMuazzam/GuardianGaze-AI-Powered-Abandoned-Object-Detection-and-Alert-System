"""Report numbers for the dashboard (admins and officers)."""

from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from statistics import mean, median

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.db.database import get_session
from app.db.models import (
    STATUS_FALSE_ALARM,
    STATUS_INVESTIGATING,
    STATUS_OPEN,
    STATUS_RESOLVED,
    Alert,
)

router = APIRouter(prefix="/reports", tags=["reports"], dependencies=[Depends(get_current_user)])

_MAX_DAY_BARS = 120


def _seconds(start: datetime, end: datetime | None) -> float | None:
    if end is None:
        return None
    return max(0.0, (end - start).total_seconds())


@router.get("/summary")
def summary(
    days: int = Query(30, ge=0, le=3650, description="0 = all time"),
    include_test: bool = False,
    tz_offset_minutes: int = Query(0, ge=-840, le=840, description="Browser offset from UTC, used to group alerts by local day"),
    session: Session = Depends(get_session),
) -> dict:
    now = datetime.now(timezone.utc)
    since = now - timedelta(days=days) if days else None

    query = select(Alert)
    if since is not None:
        query = query.where(Alert.created_at >= since)
    rows = list(session.scalars(query.order_by(Alert.created_at)))

    excluded_tests = sum(1 for a in rows if a.is_test)
    if not include_test:
        rows = [a for a in rows if not a.is_test]

    status_counts = Counter(a.status for a in rows)
    closed = status_counts[STATUS_RESOLVED] + status_counts[STATUS_FALSE_ALARM]

    response = [s for a in rows if (s := _seconds(a.created_at, a.first_response_at)) is not None]
    to_close = [s for a in rows if (s := _seconds(a.created_at, a.closed_at)) is not None]

    # Per camera / location
    per_camera: dict[tuple[str, str | None], dict] = defaultdict(lambda: {"count": 0, "false_alarms": 0})
    for a in rows:
        entry = per_camera[(a.camera_name, a.location_name)]
        entry["count"] += 1
        if a.status == STATUS_FALSE_ALARM:
            entry["false_alarms"] += 1
    by_camera = sorted(
        (
            {"camera_name": cam, "location_name": loc, **vals}
            for (cam, loc), vals in per_camera.items()
        ),
        key=lambda x: x["count"],
        reverse=True,
    )

    by_object = [
        {"label": label, "count": n} for label, n in Counter(a.object_label for a in rows).most_common()
    ]

    # Per local day (the browser's timezone), with empty days filled in.
    offset = timedelta(minutes=tz_offset_minutes)
    per_day = Counter((a.created_at + offset).date() for a in rows)
    today = (now + offset).date()
    if days:
        first_day = today - timedelta(days=days - 1)
    else:
        first_day = min(per_day) if per_day else today
    first_day = max(first_day, today - timedelta(days=_MAX_DAY_BARS - 1))
    by_day = []
    day = first_day
    while day <= today:
        by_day.append({"date": day.isoformat(), "count": per_day.get(day, 0)})
        day += timedelta(days=1)

    return {
        "days": days,
        "include_test": include_test,
        "test_alerts_excluded": 0 if include_test else excluded_tests,
        "total": len(rows),
        "status_counts": {
            s: status_counts[s]
            for s in (STATUS_OPEN, STATUS_INVESTIGATING, STATUS_RESOLVED, STATUS_FALSE_ALARM)
        },
        # Share of closed alerts that turned out to be false alarms.
        "false_alarm_rate": (status_counts[STATUS_FALSE_ALARM] / closed) if closed else None,
        "avg_response_seconds": mean(response) if response else None,
        "median_response_seconds": median(response) if response else None,
        "avg_time_to_close_seconds": mean(to_close) if to_close else None,
        "by_camera": by_camera,
        "by_object": by_object,
        "by_day": by_day,
    }
