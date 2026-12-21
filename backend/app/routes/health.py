from fastapi import APIRouter

from app.alerts import alert_hub
from app.cameras import camera_registry
from app.config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict:
    cameras = camera_registry.list()
    return {
        "status": "ok",
        "service": "guardiangaze-backend",
        "cameras_detected": len(cameras),
        "cameras_connected": sum(1 for c in cameras if c.connected),
        "detection_enabled": settings.detection_enabled,
        "yolo_model": settings.yolo_model,
        "abandon_seconds": settings.abandon_seconds,
        "alerts_sent": len(alert_hub.recent()),
        "phase": 4,
        "note": "Multi-camera streams + abandoned-object alerts over WebSocket",
    }
