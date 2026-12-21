from __future__ import annotations

import threading
from collections.abc import Callable
from pathlib import Path
from typing import Optional

import cv2
import numpy as np
from ultralytics import YOLO

from app.abandonment import BAG_LABELS, AbandonmentTracker
from app.config import settings

TARGET_CLASS_IDS = {
    0: "person",
    24: "backpack",
    26: "handbag",
    28: "suitcase",
}

TRACKER_CONFIG = str(Path(__file__).parent / "trackers" / "bytetrack_bags.yaml")

GREEN = (0, 200, 90)
RED = (40, 40, 220)
AMBER = (0, 165, 255)


class ObjectDetector:
    """
    YOLOv8 + ByteTrack with green/amber/red abandonment coloring.

    Create one per camera: ByteTrack (`persist=True`) and the abandonment timers
    keep state between frames, so sharing an instance would mix cameras' tracks.
    """

    def __init__(self, threshold_fn: Optional[Callable[[], float]] = None) -> None:
        self._lock = threading.Lock()
        self._model: Optional[YOLO] = None
        self._loaded = False
        self.tracker = AbandonmentTracker(threshold_fn)

    @property
    def is_loaded(self) -> bool:
        return self._loaded and self._model is not None

    def load(self) -> None:
        with self._lock:
            if self._loaded and self._model is not None:
                return
            self._model = YOLO(settings.yolo_model)
            self._loaded = True

    def annotate(self, frame: np.ndarray) -> tuple[np.ndarray, list[dict]]:
        """Return the annotated frame and the bags that turned abandoned on this frame."""
        events: list[dict] = []
        if not settings.detection_enabled:
            return frame, events

        self.load()
        assert self._model is not None

        results = self._model.track(
            source=frame,
            # Low floor so weak bag detections reach the tracker; filtered per class below.
            conf=min(settings.yolo_confidence, settings.bag_confidence),
            classes=list(TARGET_CLASS_IDS.keys()),
            imgsz=settings.yolo_imgsz,
            persist=True,
            tracker=TRACKER_CONFIG,
            verbose=False,
        )

        annotated = frame.copy()
        if not results:
            return annotated, events

        result = results[0]
        if result.boxes is None or len(result.boxes) == 0:
            return annotated, events

        detections: list[dict] = []
        for box in result.boxes:
            cls_id = int(box.cls[0].item())
            label = TARGET_CLASS_IDS.get(cls_id)
            if label is None:
                continue

            conf = float(box.conf[0].item())
            min_conf = settings.yolo_confidence if label == "person" else settings.bag_confidence
            if conf < min_conf:
                continue
            xyxy = tuple(int(v) for v in box.xyxy[0].tolist())
            track_id = None
            if box.id is not None:
                track_id = int(box.id[0].item())

            detections.append(
                {
                    "track_id": track_id,
                    "label": label,
                    "conf": conf,
                    "xyxy": xyxy,
                }
            )

        person_boxes = [d["xyxy"] for d in detections if d["label"] == "person"]
        seen_bag_ids: set[int] = set()

        for det in detections:
            label = det["label"]
            conf = det["conf"]
            xyxy = det["xyxy"]
            track_id = det["track_id"]
            x1, y1, x2, y2 = xyxy

            if label == "person":
                color = GREEN
                caption = f"person {conf:.2f}"
                if track_id is not None:
                    caption = f"ID {track_id} person {conf:.2f}"
            elif label in BAG_LABELS:
                if track_id is None:
                    color = GREEN
                    caption = f"{label} {conf:.2f}"
                else:
                    seen_bag_ids.add(track_id)
                    status = self.tracker.evaluate_bag(track_id, xyxy, person_boxes)
                    if status["newly_abandoned"]:
                        events.append(
                            {
                                "track_id": track_id,
                                "label": label,
                                "idle_seconds": status["idle_seconds"],
                            }
                        )
                    mode = status["color_mode"]
                    idle = status["idle_seconds"]
                    if mode == "abandoned":
                        color = RED
                        caption = f"ID {track_id} ABANDONED {label}"
                    elif mode == "watching":
                        color = AMBER
                        remaining = max(0.0, self.tracker.threshold() - idle)
                        caption = f"ID {track_id} {label} {remaining:.0f}s"
                    else:
                        color = GREEN
                        caption = f"ID {track_id} {label} {conf:.2f}"
            else:
                continue

            thickness = 3 if color == RED else 2
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, thickness)
            text_y = max(22, y1 - 8)
            cv2.putText(
                annotated,
                caption,
                (x1, text_y),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                color,
                2,
                cv2.LINE_AA,
            )

        self.tracker.prune_missing(seen_bag_ids)
        return annotated, events
