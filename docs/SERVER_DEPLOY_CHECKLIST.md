# ECS-AIMATIX server checklist

Use this after copying the latest `backend/` from the laptop repo to `D:\pcb-smart-employee\backend`.

## One-time / when schema is broken

1. Open **SSMS** → run `backend/prisma/scripts/recover-regional-migration.sql` if `cnic` / `Region` are missing or migration 207 failed.
2. Run `backend/prisma/scripts/seed-regions.sql` if `SELECT COUNT(*) FROM Region` is not **16**.
3. Run `backend/prisma/scripts/verify-regional-schema.sql` and fix anything red.

## Every deploy

```powershell
cd D:\pcb-smart-employee\backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
```

Confirm `.env`:

- `DATABASE_URL` must start with `sqlserver://` (not `postgresql://`).
- `UPLOAD_ROOT` writable path (e.g. `D:\pcb-smart-employee\uploads`).
- `JWT_SECRET` / `JWT_REFRESH_SECRET` set.

Start API: `npm start` (or your Windows service).

## Seed + import staff

1. Copy `Regional Ground Staff data.xlsx` to `D:\pcb-smart-employee\`.
2. `npm run seed:regions`
3. `$env:IMPORT_DEFAULT_PASSWORD = "ChangeMe123!"`
4. `npm run import:ground-staff -- "D:\pcb-smart-employee\Regional Ground Staff data.xlsx"`

Expected counts after import:

| Table   | Approx |
|---------|--------|
| Region  | 16     |
| Venue   | 50+    |
| User    | ~364   |

Mobile login: **CNIC** + password (`IMPORT_DEFAULT_PASSWORD` until reset in portal).

Portal login: `admin@pcb.gov.pk` / `Password123!` (from seed).

## Quick health

```powershell
curl http://localhost:3000/health
```

## Laptop packaging

From repo root on laptop:

```powershell
.\scripts\sync-backend-to-server.ps1
```

Copy `pcb-backend-sync.zip` to the server and extract **over** `backend\`, preserving server `.env`.