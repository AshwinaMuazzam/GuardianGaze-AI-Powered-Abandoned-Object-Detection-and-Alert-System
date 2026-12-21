"""In-process alert hub: camera worker threads publish, WebSocket clients subscribe."""

from __future__ import annotations

import asyncio
import threading
import uuid
from collections import deque
from datetime import datetime, timezone

_QUEUE_SIZE = 100


class AlertHub:
    def __init__(self) -> None:
        self._loop: asyncio.AbstractEventLoop | None = None
        self._subscribers: set[asyncio.Queue[dict]] = set()
        self._recent: deque[dict] = deque(maxlen=50)
        self._lock = threading.Lock()

    def bind(self, loop: asyncio.AbstractEventLoop) -> None:
        """Remember the server's event loop so threads can hand events to it."""
        self._loop = loop

    def subscribe(self) -> asyncio.Queue[dict]:
        queue: asyncio.Queue[dict] = asyncio.Queue(maxsize=_QUEUE_SIZE)
        self._subscribers.add(queue)
        return queue

    def unsubscribe(self, queue: asyncio.Queue[dict]) -> None:
        self._subscribers.discard(queue)

    def recent(self) -> list[dict]:
        with self._lock:
            return list(self._recent)

    def publish_abandoned(
        self,
        *,
        camera_id: str,
        camera_name: str,
        object_label: str,
        track_id: int,
        test: bool = False,
        alert_id: str | None = None,
        unattended_seconds: float | None = None,
        location_name: str | None = None,
        has_snapshot: bool = False,
    ) -> dict:
        """Thread-safe. Call once per bag transition to abandoned."""
        event = {
            "type": "abandoned_object",
            "id": alert_id or uuid.uuid4().hex,
            "camera_id": camera_id,
            "camera_name": camera_name,
            "object_label": object_label,
            "track_id": track_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "status": "open",
            "location_name": location_name,
            "unattended_seconds": unattended_seconds,
            "has_snapshot": has_snapshot,
        }
        if test:
            event["test"] = True

        with self._lock:
            self._recent.append(event)
        if self._loop is not None and not self._loop.is_closed():
            self._loop.call_soon_threadsafe(self._fan_out, event)
        return event

    def _fan_out(self, event: dict) -> None:
        for queue in list(self._subscribers):
            try:
                queue.put_nowait(event)
            except asyncio.QueueFull:
                pass  # slow client; drop rather than block the camera


alert_hub = AlertHub()
