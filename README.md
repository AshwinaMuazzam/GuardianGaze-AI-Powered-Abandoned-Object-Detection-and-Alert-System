# GuardianGaze: AI-Powered Abandoned Object Detection and Alert System

**GuardianGaze** is a web-based abandoned object detection system that uses computer vision and object tracking to automatically identify bags, backpacks, suitcases, and boxes left unattended beyond a configurable time threshold, then alerts security personnel through a real-time web dashboard.

Public buildings such as universities, airports, hospitals, and shopping malls rely on CCTV surveillance, but continuous monitoring of many feeds is hard for human operators. An unattended bag or package can go unnoticed for critical minutes. GuardianGaze automates that detection pipeline and gives security staff a focused stream of alerts instead of requiring them to watch every camera at all times.

> **Note:** Physical integration with live university, airport, or mall CCTV infrastructure is outside the scope of this Final Year Project. The system is demonstrated using recorded/simulated camera feeds (uploaded video files and a live webcam), while the detection, tracking, alerting, and dashboard pipeline remains fully functional end-to-end.

---

## Project Information

| Field | Details |
|--------|---------|
| **Institution** | Kohat University of Science & Technology — Institute of Computing |
| **Program** | BSCS Final Year Project (FYP) |
| **Supervisor** | Dr Samina Amin (Lecturer, Institute of Computing) |
| **Team** | Ashwina Muazzam, Faatimah Bibi, Komal Waheed Anwar |

---

## Languages

| Language | Role in the project |
|----------|---------------------|
| **Python** | Backend API, AI detection/tracking pipeline, OpenCV video handling, Ultralytics YOLOv8, ByteTrack |
| **JavaScript / TypeScript** | React (Vite) frontend dashboard |
| **SQL** | Database schemas and queries (PostgreSQL / SQLite) |
| **CSS** (via Tailwind) | Styling the web dashboard |

---

## Tech Stack

| Category | Tools / Techniques |
|----------|--------------------|
| **Frontend** | React (Vite) + Tailwind CSS |
| **Backend / API** | Python, FastAPI |
| **Computer Vision** | YOLOv8 (Ultralytics) for detection, ByteTrack for multi-object tracking, OpenCV for video handling |
| **Real-Time Communication** | WebSockets (FastAPI native support) |
| **Database** | PostgreSQL (production-style use); SQLite for local development |
| **Authentication** | JWT-based role authentication (Admin, Security Officer) |
| **Reporting / Charts** | Recharts (React charting library) |
| **Version Control** | Git & GitHub |
| **Documentation / Diagrams** | MS Word, draw.io / Lucidchart |
| **Methodology** | Agile (iterative, sprint-based development) |

---

## System & Development Requirements

### Hardware

- A standard PC or laptop for development and demonstration
- **GPU recommended** for smoother real-time inference (especially detection + tracking on video)
- Without a dedicated GPU: use a lightweight YOLOv8 variant (e.g. **YOLOv8n** or **YOLOv8s**), process at a reduced frame rate, and optimize inference for available hardware

### Software / Runtime

| Requirement | Purpose |
|-------------|---------|
| **Python 3.x** | Backend, FastAPI, OpenCV, Ultralytics YOLO, ByteTrack |
| **Node.js** (LTS recommended) | Running the React (Vite) frontend |
| **PostgreSQL** | Primary relational database (cameras, locations, users, alerts, incidents) |
| **SQLite** | Lightweight local development alternative |
| **Git** | Version control |
| Webcam and/or sample video files | Simulated camera sources for demos |

### Video Inputs (In Scope for FYP)

- Uploaded / recorded video clips
- Looped video files simulating a live feed
- Live webcam acting as a camera source

### Video Inputs (Out of Scope for FYP)

- Physical university / airport / mall CCTV hardware and network integration
- Large-scale multi-site cloud deployment (future work)

### Core Python / Frontend Libraries (High Level)

- **Ultralytics** (YOLOv8)
- **OpenCV**
- **FastAPI** (+ WebSockets)
- **React**, **Vite**, **Tailwind CSS**, **Recharts**

---

## Key Features

1. **Live Monitoring** — Display connected camera/video feeds with live-detected people and objects overlaid, plus camera status.
2. **Abandoned Object Detection** — Detect and track bags, backpacks, suitcases, and boxes; determine when an object becomes unattended.
3. **Real-Time Alerting** — Raise an alert with location, camera, object type, timestamp, unattended duration, and a scene snapshot; push it to the dashboard instantly via WebSockets.
4. **Alert Management** — Security officers can mark alerts as **Resolved**, **False Alarm**, or **Under Investigation**.
5. **Incident History & Reporting** — Store past incidents and present statistics (alerts per location, object-type breakdown, false-alarm rate, response times).

### Target Users

| Role | Responsibilities |
|------|------------------|
| **Security Officer** | Primary daily user — monitor alerts, investigate incidents, update alert status |
| **Administrator** | Manage cameras, locations, abandonment thresholds, and user accounts |
| **Institution management** | Indirect beneficiaries via improved safety reporting |

---

## Scope

### In Scope

- Detection and tracking pipeline for people and common unattended-object classes (bags, backpacks, suitcases, boxes) using a **pretrained YOLOv8** model
- Abandonment-timing algorithm with a configurable threshold per camera/location
- React-based web dashboard: live monitoring, real-time alerts, alert management, camera/location administration, and incident reports
- Role-based access for Admin and Security Officer
- Video input via uploaded/recorded clips and a live webcam feed

### Out of Scope

- Physical integration with real CCTV hardware/networks
- **Custom model training or building a new object-detection architecture from scratch** (the FYP uses pretrained YOLOv8; custom training is optional guidance only — see below)
- Facial recognition or person re-identification across separate camera feeds
- Mobile application development
- Large-scale, multi-site cloud deployment

---

## How the System Works

```mermaid
flowchart LR
  videoIn[VideoSource] --> yolo[YOLOv8Detection]
  yolo --> track[ByteTrack]
  track --> abandon[AbandonmentAlgorithm]
  abandon --> api[FastAPIBackend]
  api --> db[(PostgreSQL_or_SQLite)]
  api --> ws[WebSockets]
  ws --> dash[ReactDashboard]
```

1. Ingest video from an uploaded file, looped clip, or webcam.
2. **YOLOv8** detects people and portable objects in each frame.
3. **ByteTrack** tracks entities across frames and associates objects with the person who carried them.
4. When an object becomes separated and remains **stationary** beyond a configurable time threshold, an alert is raised.
5. The **FastAPI** backend stores incident data and pushes the alert (camera, location, object type, timestamp, snapshot) to the **React** dashboard over **WebSockets**.

---

## Running Locally (Backend + Frontend)

Run both in separate terminals (no Docker needed).

```powershell
# 1) Backend — FastAPI on http://127.0.0.1:8000
cd "d:\Projects\Ashweena FYP\code\backend"
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 2) Frontend — Vite on http://localhost:5173
cd "d:\Projects\Ashweena FYP\code\frontend"
npm run dev
```

The frontend reads the backend address from `VITE_API_BASE_URL` in `frontend/.env`
(default `http://127.0.0.1:8000`). Log in, then use **Live Monitoring**, **Cameras / Locations**
and **Settings** in the dashboard. Each camera's live page is `/{username}/dashboard/camera01`,
`/camera02`, … See `backend/README.md` for the API.

## Project Objectives

1. Design a web-based architecture that integrates a computer-vision pipeline with a real-time alerting dashboard.
2. Develop object detection and multi-object tracking using YOLOv8 and ByteTrack for people and portable objects.
3. Implement an abandonment-detection algorithm with a configurable unattended-time threshold.
4. Integrate a real-time alert pipeline (REST API + WebSockets) that delivers alerts with camera, location, object type, and snapshot data.
5. Evaluate detection accuracy, alert latency, and false-alarm rate using self-recorded test videos and simulated abandonment scenarios.

---

## Optional: Training a Custom / New Model

The FYP prototype is designed around a **pretrained YOLOv8** model. Custom training is **not required** for the core system and is listed as out of scope for the FYP. The notes below apply only if you later want to fine-tune or train a model on your own data (e.g. campus-specific scenes, better accuracy, or custom object classes).

### Language

- **Python only** — training uses the Ultralytics YOLOv8 training API and related Python tooling.

### When You Might Train

- Your environment differs a lot from general pretrained data (lighting, camera angle, clutter)
- You need better accuracy on your own recorded videos
- You want to emphasize or customize object classes used by the abandonment logic

### Data Requirements

| Requirement | Details |
|-------------|---------|
| **Labeled images / frames** | Bounding boxes around people and objects of interest |
| **Label format** | YOLO format (`.txt` per image) or COCO JSON |
| **Typical classes** | person, bag, backpack, suitcase, box (adjust as needed) |
| **Dataset split** | Train and validation sets (a test set is recommended) |
| **Volume** | Enough samples per class for stable learning; more varied scenes (angles, lighting, occlusion) improve robustness |
| **Source** | Extract frames from your videos with OpenCV, then label them |

### Tools for Training

- **Ultralytics YOLOv8** — training / fine-tuning
- **OpenCV** — frame extraction from videos
- Labeling tools such as **Roboflow**, **LabelImg**, or **CVAT**
- A **GPU** is strongly recommended for training (CPU-only training is usually too slow for practical FYP timelines)

### Can You Train Freely on Google Colab?

**Yes.** You can train or fine-tune YOLOv8 on **Google Colab Free** without paying, using a free GPU (commonly a T4) and a Colab notebook with Ultralytics installed.

| Aspect | Free Colab notes |
|--------|------------------|
| **Cost** | Free tier is usable for student-scale fine-tuning; Colab Pro is optional, not required |
| **GPU** | Free GPU access is available but not always guaranteed (queues / availability) |
| **Session limits** | Sessions can disconnect after idle time or hit runtime limits (on the order of ~12 hours); long training may need restarts |
| **Storage** | Runtime storage is temporary — keep datasets and checkpoints on **Google Drive** (or re-upload each session) |
| **Workflow** | Upload or mount your labeled dataset → install Ultralytics → train YOLOv8 → download the best weights (`.pt`) for use in GuardianGaze |

**Bottom line:** Custom training can be done **freely on Google Colab** for a small/medium labeled dataset, with free-tier limits (timeouts, GPU availability, ephemeral disk). No paid cloud is required for typical student fine-tuning, but a local GPU or Colab Pro can make longer runs more convenient.

---

## Challenges & Mitigations (Summary)

| Challenge | Mitigation |
|-----------|------------|
| No access to real CCTV infrastructure | Simulate cameras with recorded video and webcam; keep the pipeline ready for future RTSP/CCTV feeds |
| Real-time performance without GPU | Use YOLOv8n/s, reduce frame rate, optimize inference |
| False positives / negatives | Tune confidence thresholds, rely on tracking to smooth misses, support False Alarm labeling for evaluation |
| Limited FYP time and team size | Prefer pretrained models, Agile sprints, prioritize detection → alert before secondary analytics |

---

## Tentative Work Plan

| Phase | Weeks | Focus |
|-------|-------|--------|
| Requirement analysis & system design | 1–2 | Architecture, requirements, design |
| React dashboard UI | 3–5 | Monitoring, alerts, admin views |
| Detection, tracking & abandonment logic | 6–9 | YOLOv8, ByteTrack, timing algorithm |
| Backend API, database & alert integration | 10–12 | FastAPI, DB, WebSockets |
| Testing & debugging | 13–14 | Fixes and stability |
| Evaluation | 15 | Accuracy, latency, false-alarm rate |
| Final report & submission | 16–18 | Documentation and delivery |

---

## Future Work

- Connect real CCTV / RTSP camera feeds with minimal pipeline changes
- Multi-site or larger-scale deployment
- Further accuracy improvements (including optional custom training on institution-specific data)
- Broader analytics and operational reporting for security teams

---

## References

1. A. M. Qasim, N. Abbas, A. Ali, and B. A. Al-Rami Al-Ghamdi, "Abandoned object detection and classification using deep embedded vision," *IEEE Access*, vol. 12, pp. 35539–35551, 2024.
2. Saluky, "Abandoned object detection method using convolutional neural network," in *Proc. IEEE Int. Conf.*, 2020.
3. L. Zhou and J. Xu, "Enhanced abandoned object detection through adaptive dual-background modeling and SAO-YOLO integration," *Sensors*, vol. 24, no. 20, p. 6572, 2024.
4. W. Hu, T. Tan, L. Wang, and S. Maybank, "A survey on visual surveillance of object motion and behaviors," *IEEE Trans. Systems, Man, and Cybernetics, Part C*, vol. 34, no. 3, pp. 334–352, 2004.

---

## License / Academic Use

This repository is developed as a BSCS Final Year Project at Kohat University of Science & Technology (Institute of Computing). Use and extension for academic or institutional prototyping should credit the project team and supervisor.
