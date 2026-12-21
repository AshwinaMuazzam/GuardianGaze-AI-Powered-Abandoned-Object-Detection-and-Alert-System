from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import camera_settings
from app.alerts import alert_hub
from app.cameras import camera_registry
from app.config import settings
from app.db import init_db, seed_admin
from app.routes import alerts, auth, cameras, health, locations, reports, stream, users

logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(name)s - %(message)s")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_admin()
    alert_hub.bind(asyncio.get_running_loop())
    await asyncio.to_thread(camera_registry.discover)
    await asyncio.to_thread(camera_settings.apply_all)
    if settings.cameras_autoconnect:
        await asyncio.to_thread(camera_registry.connect_all)
    yield
    await asyncio.to_thread(camera_registry.shutdown)


app = FastAPI(
    title="GuardianGaze Backend",
    description=(
        "Phase 4: auto-detected cameras, per-camera annotated MJPEG streams, "
        "and abandoned-object alerts over WebSocket."
    ),
    version="0.4.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    # Any local dev origin (Vite may pick 5173, 5174, 5179, ...).
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(locations.router)
app.include_router(reports.router)
app.include_router(cameras.router)
app.include_router(alerts.router)
app.include_router(stream.router)


@app.get("/")
def root() -> dict:
    return {
        "name": "GuardianGaze Backend",
        "docs": "/docs",
        "health": "/health",
        "cameras": "/cameras",
        "alerts_ws": "/ws/alerts",
    }
