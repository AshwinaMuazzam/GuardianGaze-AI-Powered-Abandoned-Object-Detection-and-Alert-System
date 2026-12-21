# GuardianGaze Backend (Phase 4)

Auto-detected webcams + YOLOv8 + ByteTrack, one capture/detection worker per camera.
Bags left alone and still for `ABANDON_SECONDS` (default 30) turn **red**, and each
transition to red is pushed once over a WebSocket for browser notifications.

## Box colors

| Color | Meaning |
|-------|---------|
| Green | Person, or bag still with / near a person |
| Amber | Bag alone and idle — countdown to abandoned |
| Red | Abandoned (idle + unattended ≥ threshold) |

Detects: person, backpack, handbag, suitcase.

## Cameras

- On startup the backend probes OpenCV indexes `0 … CAMERA_PROBE_MAX-1` (DirectShow on Windows).
- IDs are stable per index: index 0 → `camera01`, index 1 → `camera02`, …
- Names: real device names when the OS exposes them reliably (see below), otherwise
  `Camera 01 (index 0)`. Names are never guessed.
- **Default:** every detected camera is **connected** at startup (`CAMERAS_AUTOCONNECT=true`).
  Connected = the device is held open, frames are captured, YOLO + abandonment run and alerts
  fire, even when nobody is watching. Disconnect releases the device for other apps.
- Each camera has its own tracker and abandonment timers, so cameras never mix.

Device names on Windows: with one camera, the name comes from Windows' device list. With
several cameras that list's order isn't the OpenCV index order, so names fall back to
`Camera NN (index N)` — unless the optional `pygrabber` package is installed
(`pip install pygrabber`), which reads DirectShow's own order and names every camera exactly.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check + camera counts |
| GET | `/cameras` | Detected cameras, specs, connection state |
| POST | `/cameras/refresh` | Re-probe camera indexes (connected cameras are kept) |
| GET | `/cameras/{id}` | One camera |
| POST | `/cameras/{id}/connect` | Open device, start capture + detection (409 if busy/unavailable) |
| POST | `/cameras/{id}/disconnect` | Stop and release the device |
| GET | `/cameras/{id}/stream` | Annotated MJPEG live feed (409 if disconnected) |
| GET | `/cameras/{id}/snapshot` | Latest annotated frame as JPEG (dashboard thumbnails) |
| WS | `/ws/alerts` | Pushes `abandoned_object` events |
| GET | `/alerts/recent` | Last 50 alerts (memory only) |
| POST | `/alerts/test?camera_id=camera01` | Dev aid: emit a fake alert (`"test": true`) |
| GET | `/stream` | Deprecated: redirects to the first connected camera's stream |
| GET | `/docs` | API docs |

Alert event (sent once when a bag first turns red; if it is picked up and later abandoned
again, a new event is sent):

```json
{
  "type": "abandoned_object",
  "id": "5f0c…",
  "camera_id": "camera01",
  "camera_name": "HP TrueVision HD Camera",
  "object_label": "backpack",
  "track_id": 12,
  "timestamp": "2026-10-10T18:40:15.064703+00:00"
}
```

## Config (`.env`)

- `CAMERA_PROBE_MAX` — how many indexes to probe (default `4`)
- `CAMERAS_AUTOCONNECT` — connect detected cameras on startup (default `true`)
- `CORS_ORIGINS` — extra comma-separated origins; any `http://localhost:*` / `http://127.0.0.1:*` is already allowed
- `ABANDON_SECONDS` — idle time before red (default `30`)
- `STATIONARY_PX` — max center movement per frame to count as still
- `PERSON_ASSOC_PX` — how close a bag must be to a person to count as attended
- `YOLO_MODEL` — default `yolov8n.pt`
- `FRAME_WIDTH` / `FRAME_HEIGHT` / `JPEG_QUALITY`

`CAMERA_INDEX` is no longer used.

## Run

```powershell
cd "d:\Projects\Ashweena FYP\code\backend"
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open `http://127.0.0.1:8000/cameras`, then `http://127.0.0.1:8000/cameras/camera01/stream`.

## How to test abandonment

1. Hold a backpack/handbag near you → green.
2. Put it down and walk away → amber with countdown.
3. Leave it still ~30s → red `ABANDONED` (one alert is sent).
4. Pick it up again → green. Leave it again → a new alert.

Tip: set `ABANDON_SECONDS=10` in `.env` for quicker testing.
