from __future__ import annotations

import os
from dataclasses import dataclass, field

from dotenv import load_dotenv

load_dotenv()


def _int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return int(raw)


def _float(name: str, default: float) -> float:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return float(raw)


def _bool(name: str, default: bool) -> bool:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _list(name: str) -> list[str]:
    raw = os.getenv(name) or ""
    return [item.strip() for item in raw.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    host: str = os.getenv("HOST", "0.0.0.0")
    port: int = _int("PORT", 8000)
    # Extra allowed origins on top of any http://localhost:* / http://127.0.0.1:* origin.
    cors_origins: list[str] = field(default_factory=lambda: _list("CORS_ORIGINS"))

    # Camera discovery: probe OpenCV indexes 0 .. CAMERA_PROBE_MAX-1.
    camera_probe_max: int = _int("CAMERA_PROBE_MAX", 4)
    # Connect (start capture + detection) every detected camera on startup.
    cameras_autoconnect: bool = _bool("CAMERAS_AUTOCONNECT", True)

    jpeg_quality: int = _int("JPEG_QUALITY", 80)
    frame_width: int = _int("FRAME_WIDTH", 1280)
    frame_height: int = _int("FRAME_HEIGHT", 720)
    yolo_model: str = os.getenv("YOLO_MODEL", "yolov8n.pt")
    # Minimum score for a person. Bags use their own, lower threshold: YOLOv8 scores
    # backpacks / handbags / suitcases much lower than people.
    yolo_confidence: float = _float("YOLO_CONFIDENCE", 0.35)
    bag_confidence: float = _float("BAG_CONFIDENCE", 0.15)
    # Inference size. 640 is fastest; 960 finds smaller / farther bags but costs more CPU.
    yolo_imgsz: int = _int("YOLO_IMGSZ", 640)
    detection_enabled: bool = _bool("DETECTION_ENABLED", True)
    abandon_seconds: float = _float("ABANDON_SECONDS", 15.0)
    stationary_px: float = _float("STATIONARY_PX", 18.0)
    person_assoc_px: float = _float("PERSON_ASSOC_PX", 120.0)
    track_ttl_seconds: float = _float("TRACK_TTL_SECONDS", 3.0)

    # Database. SQLite file by default; switch to PostgreSQL by changing this URL.
    database_url: str = os.getenv("DATABASE_URL") or "sqlite:///./guardiangaze.db"
    # First admin account, created on first startup if it doesn't exist.
    admin_name: str = os.getenv("ADMIN_NAME") or "Administrator"
    admin_email: str = os.getenv("ADMIN_EMAIL") or ""
    admin_password: str = os.getenv("ADMIN_PASSWORD") or ""

    # Where alert snapshot images are saved (default: backend/snapshots).
    snapshot_dir: str = os.getenv("SNAPSHOT_DIR") or ""

    # Login tokens. Set JWT_SECRET to a long random string in `.env`.
    jwt_secret: str = os.getenv("JWT_SECRET") or "dev-only-change-me-please-use-a-long-random-string"
    jwt_expire_minutes: int = _int("JWT_EXPIRE_MINUTES", 480)


settings = Settings()
