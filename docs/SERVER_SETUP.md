# ECS-AIMATIX server setup (PCB Smart Employee)

Use this on the production Windows server. **Do not commit secrets** — keep credentials only in local `.env` files.

## 1. SQL Server database

1. Open SQL Server Management Studio on the server.
2. Create database: `pcb_smart_employee`.
3. Note host, port (default `1433`), SQL login, and password for the app user (e.g. `sa` or a dedicated login).

## 2. Backend API

```powershell
cd C:\path\to\pcb-smart-employee\backend
copy .env.example .env
# Edit .env: DATABASE_URL, JWT secrets, CORS_ORIGIN, UPLOAD_ROOT
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run build
npm run start
```

**`DATABASE_URL` format (Prisma SQL Server):**

```text
sqlserver://HOST:1433;database=pcb_smart_employee;user=USER;password=PASSWORD;encrypt=true;trustServerCertificate=true
```

Use the server’s real host (e.g. `localhost` if API and SQL are on the same machine).

**Upload root (face photos later):**

```text
UPLOAD_ROOT=D:\pcb-smart-employee\App_Data\uploads
```

Create that folder tree on `D:\` before enabling face enrollment.

**CORS:** include the portal origin, e.g. `http://localhost:5173` for dev and your production portal URL.

**Run API at boot (no manual `npm start`):** copy `scripts\windows\` to the server, then as Administrator:

```powershell
cd D:\pcb-smart-employee\backend
npm run build
powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-api-task.ps1
powershell -ExecutionPolicy Bypass -File D:\pcb-smart-employee\scripts\windows\install-pcb-face-task.ps1
```

Logs: `backend\pcb-api.log`, `face_service\face_service.log`. Tasks: **PCB-SmartEmployee-API**, **PCB-SmartEmployee-FaceService**.

**Where data lives (tables + face folders):** [DATA_STORAGE.md](DATA_STORAGE.md)

## 3. Admin portal

```powershell
cd C:\path\to\pcb-smart-employee\portal
copy .env.example .env
# VITE_API_URL=http://YOUR_API_HOST:4000/api/v1
npm install
npm run build
```

Serve `portal/dist` with IIS static site or `npm run preview` for testing.

## 4. Mobile app

Point Expo at the same API:

```powershell
$env:EXPO_PUBLIC_API_URL="http://YOUR_API_HOST:4000/api/v1"
```

Use the LAN or public URL reachable from phones.

## 5. Smoke test

1. `GET /health` → `200`
2. Portal login with seeded admin (`admin@pcb.gov.pk` after seed — change password in production)
3. Create manager, then employee with that manager selected
4. Mobile login as manager / employee

## Next phases (not in Phase 1)

- Face engine + `D:\` enroll/track photos (SmartSWM pattern)
- Portal attendance map + face gallery