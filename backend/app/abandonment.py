from __future__ import annotations

import math
import time
from collections.abc import Callable
from dataclasses import dataclass, field

from app.config import settings

BAG_LABELS = {"backpack", "handbag", "suitcase"}


@dataclass
class BagTrackState:
    last_center: tuple[float, float]
    anchor_center: tuple[float, float]
    idle_started_at: float | None = None
    abandoned: bool = False
    last_seen_at: float = field(default_factory=time.time)


def _center(xyxy: tuple[int, int, int, int]) -> tuple[float, float]:
    x1, y1, x2, y2 = xyxy
    return ((x1 + x2) / 2.0, (y1 + y2) / 2.0)


def _distance(a: tuple[float, float], b: tuple[float, float]) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def _point_to_rect_distance(
    point: tuple[float, float],
    rect: tuple[int, int, int, int],
) -> float:
    px, py = point
    x1, y1, x2, y2 = rect
    dx = max(x1 - px, 0.0, px - x2)
    dy = max(y1 - py, 0.0, py - y2)
    return math.hypot(dx, dy)


class AbandonmentTracker:
    """
    A bag becomes abandoned (red) when it is away from people and
    stays nearly stationary for ABANDON_SECONDS.

    One instance per camera, so timers never mix across cameras. The result's
    `newly_abandoned` is True only on the frame a bag first turns red.
    """

    def __init__(self, threshold_fn: Callable[[], float] | None = None) -> None:
        self._bags: dict[int, BagTrackState] = {}
        # Read on every frame, so a change made in the admin screen applies immediately.
        self.threshold: Callable[[], float] = threshold_fn or (lambda: settings.abandon_seconds)

    def reset(self) -> None:
        self._bags.clear()

    def evaluate_bag(
        self,
        track_id: int,
        xyxy: tuple[int, int, int, int],
        person_boxes: list[tuple[int, int, int, int]],
    ) -> dict:
        now = time.time()
        center = _center(xyxy)
        near_person = self._is_near_person(center, person_boxes)

        state = self._bags.get(track_id)
        if state is None:
            state = BagTrackState(last_center=center, anchor_center=center)
            self._bags[track_id] = state

        moved_from_last = _distance(center, state.last_center)
        moved_from_anchor = _distance(center, state.anchor_center)
        state.last_center = center
        state.last_seen_at = now

        # Detector boxes jitter, more so for big / close bags, so the "still" tolerance
        # grows with the bag's size (never below STATIONARY_PX).
        x1, y1, x2, y2 = xyxy
        tolerance = max(settings.stationary_px, 0.2 * min(x2 - x1, y2 - y1))
        stationary = moved_from_last <= tolerance

        if near_person:
            state.idle_started_at = None
            state.abandoned = False
            state.anchor_center = center
            return {
                "abandoned": False,
                "newly_abandoned": False,
                "idle_seconds": 0.0,
                "color_mode": "attended",
            }

        # Alone: restart timer if the bag moves enough.
        if (not stationary) or moved_from_anchor > tolerance * 3:
            state.anchor_center = center
            state.idle_started_at = now if stationary else None
            state.abandoned = False
            return {
                "abandoned": False,
                "newly_abandoned": False,
                "idle_seconds": 0.0,
                "color_mode": "watching",
            }

        if state.idle_started_at is None:
            state.idle_started_at = now

        idle_seconds = now - state.idle_started_at
        if idle_seconds >= self.threshold():
            newly_abandoned = not state.abandoned
            state.abandoned = True
            return {
                "abandoned": True,
                "newly_abandoned": newly_abandoned,
                "idle_seconds": idle_seconds,
                "color_mode": "abandoned",
            }

        return {
            "abandoned": False,
            "newly_abandoned": False,
            "idle_seconds": idle_seconds,
            "color_mode": "watching",
        }

    def prune_missing(self, seen_bag_ids: set[int]) -> None:
        now = time.time()
        stale = [
            tid
            for tid, st in self._bags.items()
            if tid not in seen_bag_ids and now - st.last_seen_at > settings.track_ttl_seconds
        ]
        for tid in stale:
            del self._bags[tid]

    def _is_near_person(
        self,
        bag_center: tuple[float, float],
        person_boxes: list[tuple[int, int, int, int]],
    ) -> bool:
        if not person_boxes:
            return False
        threshold = settings.person_assoc_px
        return any(
            _point_to_rect_distance(bag_center, box) <= threshold for box in person_boxes
        )
