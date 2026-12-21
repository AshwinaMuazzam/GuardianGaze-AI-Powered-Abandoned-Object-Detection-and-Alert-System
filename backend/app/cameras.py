"""
Camera registry: auto-detects webcams and runs one capture + detection worker per
connected camera.

- IDs are stable per OpenCV index: index 0 -> camera01, index 1 -> camera02, ...
- "Connected" means the backend holds the device open and is capturing, running
  YOLO + abandonment, and publishing alerts — whether or not anyone is watching.
- Disconnect releases the VideoCapture so the device is free for other apps.
"""

from __future__ import annotations

import logging
import sys
import threading
import time
from dataclasses import dataclass, field
from typing import Optional

import cv2

from app import alert_store
from app.camera_names import resolve_device_names
from app.config import settings
from app.detector import ObjectDetector

log = logging.getLogger("guardiangaze.cameras")

try:  # quieten OpenCV's warnings while probing indexes that don't exist
    cv2.utils.logging.setLogLevel(cv2.utils.logging.LOG_LEVEL_ERROR)
except AttributeError:
    pass

_OPEN_TIMEOUT_S = 3.0
_MAX_READ_FAILURES = 60  # ~3s of consecutive failed reads -> treat device as lost


class CameraError(RuntimeError):
    pass


def camera_id_for(index: int) -> str:
    return f"camera{index + 1:02d}"


def _open_capture(index: int, fallback: bool = True) -> cv2.VideoCapture:
    # CAP_DSHOW improves webcam open reliability on many Windows setups.
    if sys.platform == "win32":
        cap = cv2.VideoCapture(index, cv2.CAP_DSHOW)
        if cap.isOpened() or not fallback:
            return cap
        cap.release()
    return cv2.VideoCapture(index)


def _first_frame(cap: cv2.VideoCapture, timeout: float = _OPEN_TIMEOUT_S):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        ok, frame = cap.read()
        if ok and frame is not None:
            return frame
        time.sleep(0.05)
    return None


@dataclass
class CameraEntry:
    id: str
    index: int
    label: str
    device_name: Optional[str] = None
    name_source: str = "fallback"
    width: Optional[int] = None
    height: Optional[int] = None
    fps: Optional[float] = None
    status: str = "disconnected"  # connected | connecting | disconnected | error
    error: Optional[str] = None
    worker: Optional["CameraWorker"] = field(default=None, repr=False)
    # Set by the admin (Cameras / Locations screen), loaded from the database.
    custom_name: Optional[str] = None
    location_id: Optional[int] = None
    location_name: Optional[str] = None
    abandon_seconds: Optional[float] = None

    @property
    def default_name(self) -> str:
        return self.device_name or f"{self.label} (index {self.index})"

    @property
    def name(self) -> str:
        return self.custom_name or self.default_name

    @property
    def threshold(self) -> float:
        """Seconds a bag must sit alone before it counts as abandoned on this camera."""
        return self.abandon_seconds or settings.abandon_seconds

    @property
    def connected(self) -> bool:
        return self.worker is not None and self.worker.running

    def to_dict(self) -> dict:
        status = self.status
        if status == "connected" and not self.connected:
            status = "error" if self.error else "disconnected"
        return {
            "id": self.id,
            "index": self.index,
            "label": self.label,
            "name": self.name,
            "device_name": self.device_name,
            "name_source": self.name_source,
            "connected": self.connected,
            "status": status,
            "error": self.error,
            "resolution": (
                {"width": self.width, "height": self.height}
                if self.width and self.height
                else None
            ),
            "fps": self.fps,
            "detection": settings.detection_enabled,
            "stream_path": f"/cameras/{self.id}/stream",
            "custom_name": self.custom_name,
            "location_id": self.location_id,
            "location_name": self.location_name,
            "abandon_seconds": self.abandon_seconds,
            "effective_abandon_seconds": self.threshold,
            "default_abandon_seconds": settings.abandon_seconds,
        }


class CameraWorker:
    """Owns one VideoCapture; captures, annotates and keeps the latest JPEG."""

    def __init__(self, entry: CameraEntry) -> None:
        self._entry = entry
        self._cap: Optional[cv2.VideoCapture] = None
        self._stop = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._frame_lock = threading.Lock()
        self._jpeg: Optional[bytes] = None
        self._seq = 0

    @property
    def running(self) -> bool:
        return self._thread is not None and self._thread.is_alive() and not self._stop.is_set()

    def latest(self) -> tuple[int, Optional[bytes]]:
        with self._frame_lock:
            return self._seq, self._jpeg

    def open(self) -> None:
        """Open the device and confirm it delivers frames. Raises CameraError."""
        index = self._entry.index
        cap = _open_capture(index)
        if not cap.isOpened():
            cap.release()
            raise CameraError(
                f"Could not open camera index {index}. "
                "Check that it is plugged in and not in use by another app."
            )

        cap.set(cv2.CAP_PROP_FRAME_WIDTH, settings.frame_width)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, settings.frame_height)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        frame = _first_frame(cap)
        if frame is None:
            cap.release()
            raise CameraError(
                f"Camera index {index} opened but sent no frames — "
                "it is probably in use by another app (Teams, Zoom, Camera…)."
            )

        self._entry.height, self._entry.width = frame.shape[:2]
        fps = cap.get(cv2.CAP_PROP_FPS)
        self._entry.fps = round(float(fps), 1) if fps and fps > 0 else None
        self._cap = cap

    def start(self) -> None:
        self._thread = threading.Thread(
            target=self._run, name=f"camera-{self._entry.id}", daemon=True
        )
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        if self._thread is not None and self._thread is not threading.current_thread():
            self._thread.join(timeout=5)
        self._release()

    def _release(self) -> None:
        if self._cap is not None:
            self._cap.release()
            self._cap = None

    def _run(self) -> None:
        entry = self._entry
        detector = ObjectDetector(lambda: entry.threshold)
        failures = 0
        try:
            if settings.detection_enabled:
                detector.load()

            while not self._stop.is_set():
                cap = self._cap
                if cap is None:
                    break
                ok, frame = cap.read()
                if not ok or frame is None:
                    failures += 1
                    if failures >= _MAX_READ_FAILURES:
                        raise CameraError("Camera stopped sending frames (unplugged or taken by another app).")
                    time.sleep(0.05)
                    continue
                failures = 0

                try:
                    annotated, events = detector.annotate(frame)
                except Exception:
                    # Keep the stream alive even if a single inference fails.
                    log.exception("Detection failed on %s", entry.id)
                    annotated, events = frame, []

                ok, buffer = cv2.imencode(
                    ".jpg", annotated, [int(cv2.IMWRITE_JPEG_QUALITY), settings.jpeg_quality]
                )
                jpeg_bytes = buffer.tobytes() if ok else None

                # Save each new alert (with a snapshot showing the red box) and push it.
                for event in events:
                    alert_store.record_and_publish(
                        camera_id=entry.id,
                        camera_name=entry.name,
                        object_label=event["label"],
                        track_id=event["track_id"],
                        unattended_seconds=event.get("idle_seconds"),
                        jpeg=jpeg_bytes,
                    )

                if jpeg_bytes is not None:
                    with self._frame_lock:
                        self._jpeg = jpeg_bytes
                        self._seq += 1
        except Exception as exc:
            log.error("Camera %s worker stopped: %s", entry.id, exc)
            entry.error = str(exc)
            entry.status = "error"
        finally:
            self._stop.set()
            self._release()


class CameraRegistry:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._cameras: dict[str, CameraEntry] = {}

    # ---------------------------------------------------------------- queries

    def list(self) -> list[CameraEntry]:
        with self._lock:
            return sorted(self._cameras.values(), key=lambda c: c.index)

    def get(self, camera_id: str) -> Optional[CameraEntry]:
        with self._lock:
            return self._cameras.get(camera_id)

    # ------------------------------------------------------------- discovery

    def discover(self) -> list[CameraEntry]:
        """Probe indexes. Connected cameras are kept as-is (their device is busy with us)."""
        with self._lock:
            busy = {c.index for c in self._cameras.values() if c.connected}
            found: dict[int, tuple[Optional[int], Optional[int]]] = {}

            for index in range(settings.camera_probe_max):
                if index in busy:
                    continue
                # DirectShow only while probing: the generic fallback is slow and noisy.
                cap = _open_capture(index, fallback=False)
                try:
                    if not cap.isOpened():
                        continue
                    frame = _first_frame(cap, timeout=1.5)
                    if frame is not None:
                        h, w = frame.shape[:2]
                        found[index] = (w, h)
                    else:
                        found[index] = (None, None)  # exists, but busy elsewhere
                finally:
                    cap.release()

            names = resolve_device_names(sorted(found.keys() | busy))

            updated: dict[str, CameraEntry] = {}
            for entry in self._cameras.values():
                if entry.connected:
                    updated[entry.id] = entry

            for index, (w, h) in found.items():
                cam_id = camera_id_for(index)
                entry = self._cameras.get(cam_id) or CameraEntry(
                    id=cam_id, index=index, label=f"Camera {index + 1:02d}"
                )
                entry.width, entry.height = w or entry.width, h or entry.height
                entry.status = "disconnected"
                entry.error = (
                    None
                    if w is not None
                    else "Detected, but it is not sending frames (in use by another app?)."
                )
                updated[cam_id] = entry

            for entry in updated.values():
                if entry.index in names:
                    entry.device_name, entry.name_source = names[entry.index]

            self._cameras = updated
            log.info(
                "Detected cameras: %s",
                ", ".join(f"{c.id}={c.name}" for c in self.list()) or "none",
            )
            return self.list()

    # ------------------------------------------------------ connect / disconnect

    def connect(self, camera_id: str) -> CameraEntry:
        with self._lock:
            entry = self._cameras.get(camera_id)
            if entry is None:
                raise KeyError(camera_id)
            if entry.connected:
                return entry

            entry.status = "connecting"
            entry.error = None
            worker = CameraWorker(entry)
            try:
                worker.open()
            except CameraError as exc:
                entry.status = "error"
                entry.error = str(exc)
                raise
            entry.worker = worker
            entry.status = "connected"
            worker.start()
            log.info("Connected %s (index %s)", entry.id, entry.index)
            return entry

    def disconnect(self, camera_id: str) -> CameraEntry:
        with self._lock:
            entry = self._cameras.get(camera_id)
            if entry is None:
                raise KeyError(camera_id)
            if entry.worker is not None:
                entry.worker.stop()
                entry.worker = None
            entry.status = "disconnected"
            entry.error = None
            log.info("Disconnected %s (index %s)", entry.id, entry.index)
            return entry

    def connect_all(self) -> None:
        for entry in self.list():
            try:
                self.connect(entry.id)
            except CameraError as exc:
                log.warning("Could not auto-connect %s: %s", entry.id, exc)

    def shutdown(self) -> None:
        for entry in self.list():
            if entry.worker is not None:
                entry.worker.stop()
                entry.worker = None


camera_registry = CameraRegistry()
