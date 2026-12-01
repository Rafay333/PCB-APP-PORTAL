# Keep PCB API live on port 4000 (always on)

Goal: `http://223.123.65.59:4000` works 24/7 after reboot — no manual `npm run start`.

---

## One-time setup on ECS-AIMATIX

### 1. Copy scripts from laptop (if missing)

Folder must exist:

`D:\pcb-smart-employee\scripts\windows\`

Files: `install-pcb-api-task.ps1`, `install-pcb-face-task.ps1`, `start-pcb-api.bat`, `start-pcb-face.bat`

### 2. Build API

```powershell
cd D:\pcb-smart-employee\backend
npm install
npm run build
```

Confirm `.env` has `PORT=4000`, braced `DATABASE_URL`, face vars, `UPLOAD_ROOT`.

### 3. Register Windows scheduled tasks (runs at boot)

**Administrator PowerShell:**

```powershell
powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-face-task.ps1
powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-api-task.ps1
```

Tasks created:

| Task | Port | Public? |
|------|------|--------|
| **PCB-SmartEmployee-FaceService** | 8000 | No (`127.0.0.1` only) |
| **PCB-SmartEmployee-API** | **4000** | Yes (`0.0.0.0` — internet via `223.123.65.59`) |

### 4. Stop old manual processes

```powershell
taskkill /F /IM node.exe
```

Then start only via tasks (or reboot).

```powershell
Start-ScheduledTask -TaskName PCB-SmartEmployee-FaceService
Start-Sleep -Seconds 15
Start-ScheduledTask -TaskName PCB-SmartEmployee-API
```

### 4b. If `/health` is empty after tasks

Scheduled tasks run as **SYSTEM**, which often has **no `node` on PATH**. Re-run `install-pcb-api-task.ps1` (it writes `backend\start-pcb-api-service.bat` with full `node.exe` path).

Check log:

```powershell
Get-Content D:\pcb-smart-employee\backend\pcb-api.log -Tail 40
```

### 4c. `EADDRINUSE` in `pcb-api.log`

Port **4000 is already in use** — usually the API is **already running** (not “down”). Confirm:

```powershell
netstat -ano | findstr :4000
curl.exe http://127.0.0.1:4000/health
tasklist /FI "PID eq <pid-from-netstat>"
```

Do **not** run `Start-ScheduledTask` again while Node is listening; that starts a second copy and crashes with `EADDRINUSE`.

**Clean restart** (only when you need to recycle the API):

```powershell
$pid = (Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue).OwningProcess
if ($pid) { Stop-Process -Id $pid -Force }
Start-Sleep -Seconds 2
Start-ScheduledTask -TaskName PCB-SmartEmployee-API
```

### 5. Verify “live”

**On server:**

```powershell
(Invoke-WebRequest -Uri http://127.0.0.1:4000/health -UseBasicParsing).Content
```

**On laptop / phone (internet):**

`http://223.123.65.59:4000/health`

Hosting panel: **inbound TCP 4000** allowed (you already use public health OK).

### 6. After reboot

Wait ~1 minute, hit `/health` again. No RDP login required for API to run (tasks run as SYSTEM at startup).

---

## Logs if something dies

| Service | Log file |
|---------|----------|
| API | `D:\pcb-smart-employee\backend\pcb-api.log` |
| Face | `D:\pcb-smart-employee\face_service\face_service.log` |

**Task Scheduler** → **Task Scheduler Library** → right-click task → **Run** / **History**.

---

## Live URLs (keep using these)

| Use | URL |
|-----|-----|
| Health | `http://223.123.65.59:4000/health` |
| Mobile API | `http://223.123.65.59:4000/api/v1` |
| Face photos | `http://223.123.65.59:4000/uploads/...` |

Face ML never needs public port 8000; only Node on **4000** is “live” for clients.

---

## Portal “live” (optional)

Portal is separate — run on server with IIS/nginx, or dev on laptop pointing at `223.123.65.59:4000`. API on 4000 is the backend; portal is just a website calling that URL.