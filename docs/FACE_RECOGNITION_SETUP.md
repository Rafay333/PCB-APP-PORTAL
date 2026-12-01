# Face recognition on ECS-AIMATIX (PCB pattern)

PCB uses the same **two-layer** design as **SmartSWM** and **CDA Clean Islamabad**:

| Layer | Role |
|--------|------|
| **Node API** (`backend`, port **4000**) | Auth, attendance, saves **3 enrollment JPGs**, calls face engine, stores **512-d template**, serves `/uploads/...` for HR portal |
| **Python face service** (InsightFace, port **8000** or **8001**) | Loads **buffalo_l** model locally (not uploaded per employee). `POST /embed` turns a photo into an embedding vector |
| **Mobile** | Same as CDA: `image0`, `image1`, `image2` on `POST /api/v1/face/register` |
| **Portal** | **Face gallery** + user list show `facePhotoPath` as HR preview (enrollment photo) |

You do **not** upload the ML model through the mobile app. The **model runs on the server once**; only **photos** and derived **template.json** are per employee.

---

## What is already working (PCB)

- Mobile → `POST /api/v1/face/register` → files under `{UPLOAD_ROOT}/faces/{userId}/`
- Database: `faceRegistered`, `facePhotoPath` (primary image)
- Static files: `GET http://SERVER:4000/uploads/faces/...`

## What the Python service adds (SmartSWM `face_service`)

Reference (do not edit): `SmartSWM/SmartSWM/face_service/`

On first start, InsightFace downloads **~280 MB** into `MODEL_ROOT` (default `~/.insightface/models/buffalo_l/`). Optional anti-spoof ONNX: `download_antispoof_model.ps1`.

Endpoints (header **`X-API-Key`** required):

| Method | Path | Use |
|--------|------|-----|
| GET | `/health` | Model loaded? |
| POST | `/embed` | `file` + optional `purpose=enroll` → `embedding` (512 floats) |
| POST | `/compare` | Test two faces |

---

## Server setup (Windows)

### 1. Copy face service (no `venv`)

From laptop, copy **only**:

`SmartSWM\SmartSWM\face_service\` → `D:\pcb-smart-employee\face_service\`

Exclude `venv`, `.env` (create new on server).

Or run:

```powershell
cd C:\Users\a.rafay\pcb-smart-employee
powershell -ExecutionPolicy Bypass -File .\scripts\setup-pcb-face-service.ps1 -Dest D:\pcb-smart-employee\face-service
```

### 2. Python env on server

```powershell
cd D:\pcb-smart-employee\face-service
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
notepad .env
```

Copy template: [`face_service.env.pcb.example`](face_service.env.pcb.example) → `D:\pcb-smart-employee\face_service\.env`

**`pip install` failed on `insightface` (MSVC)?** You can skip Build Tools on the server:

1. On **laptop** (already built once): folder `face_service-wheels\` (~257 MB) or run `scripts\pack-face-service-wheels.ps1`.
2. Zip → copy to server as `D:\pcb-smart-employee\face_service-wheels\`.
3. On server:

```powershell
cd D:\pcb-smart-employee\face_service-wheels
powershell -ExecutionPolicy Bypass -File .\INSTALL_ON_SERVER.ps1
```

Requires **Python 3.12 64-bit** on the server (same as the wheel `cp312`).  
Alternatively install [Visual C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) on the server and `pip install -r requirements.txt` normally.

Generate key:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Start (first run downloads models — needs internet once):

```powershell
python run.py
```

Test:

```powershell
curl -H "X-API-Key: YOUR_KEY" http://127.0.0.1:8000/health
```

**Firewall:** Prefer binding **`127.0.0.1`** so only the Node API talks to face service. If you opened **8000** publicly, restrict to localhost in production.

Optional scheduled task: `install_as_windows_task.ps1` (adapt task name to **PCB-FaceService**).

### 3. Node `backend\.env`

```ini
FACE_RECOGNITION_ENABLED=true
FACE_SERVICE_URL=http://127.0.0.1:8000
FACE_SERVICE_API_KEY=<same as Python API_KEY>
FACE_MATCH_THRESHOLD=0.45
UPLOAD_ROOT=D:\pcb-smart-employee\App_Data\uploads
```

Restart API after change.

### 4. Enrollment flow (automatic when recognition is on)

1. Mobile uploads 3 JPGs (unchanged).
2. Node saves files.
3. Node calls **`POST /embed`** three times (`purpose=enroll`).
4. Node averages embeddings → writes  
   `{UPLOAD_ROOT}/faces/{userId}/template.json`
5. `User.faceTemplateId` = `template.json` (used at verify/check-in later).

### 5. HR / portal pictures

- **Primary HR thumbnail:** `User.facePhotoPath` →  
  `http://SERVER:4000/uploads/faces/{userId}/image0-....jpg`
- Portal **`VITE_API_URL`**: set base API; upload URLs are derived (see `portal/.env.example`).
- **Face gallery** (`/faces`): lists users with enrolled face; shows the same primary photo.
- All three enrollment images stay on disk as `image0`, `image1`, `image2` (admin viewing all 3 — same as SmartSWM — can be added as `GET /api/v1/users/:id/face-photo?index=0` later).

CDA registers **on behalf of staff** via supervisor API; PCB staff **self-register** on mobile, HR **reviews** in the portal gallery.

---

## CDA vs SmartSWM vs PCB (quick map)

| | CDA | SmartSWM | PCB |
|---|-----|----------|-----|
| Mobile enroll | 3 photos → supervisor `hr-photo-face/register` | Similar + .NET storage | `POST /face/register` |
| Model | Server-side embed service | `face_service` FastAPI | Copy SmartSWM `face_service` |
| Attendance verify | 3 live frames + liveness | Burst + embed compare | Phase 2: `POST /face/verify` + attendance |
| HR photos | Supervisor web + API | Employee list `FacePhoto` handler | Portal face gallery |

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Photos save but no `template.json` | `FACE_RECOGNITION_ENABLED=true`, `FACE_SERVICE_URL` set, Python service running, API key matches |
| `/embed` NO_FACE | Better light, one face, closer crop |
| Portal broken images | `VITE_API_URL` must point to Node (e.g. `http://192.168.x.x:4000/api/v1`); uploads served on same host |
| Model download fails | Copy `buffalo_l` folder from another machine into `MODEL_ROOT` |
| Port 8000 | Set `PORT=8000` in Python `.env`; Node `FACE_SERVICE_URL=http://127.0.0.1:8000` |

---

## Phase 2 (not required for enrollment)

- Attendance: send live photo(s), `POST /face/verify`, compare to `template.json` (CDA uses 3-frame burst).
- Anti-spoof scores from `/embed` → flag suspicious marks in portal attendance (SmartSWM field dashboard).
- Portal: show `image1` / `image2` tiles per employee.