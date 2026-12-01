# Import `Regional Ground Staff data.xlsx` into SQL Server

The spreadsheet columns map to the database like this:

| Excel column | Database |
|--------------|----------|
| Name | `User.fullName` |
| CNIC | `User.cnic` (unique, mobile login later) |
| Deslgnatlon | `User.designation` |
| Region | `Region` + `User.regionId` |
| Ground / Venue | `Venue` + `User.venueId` |

Each row becomes an **EMPLOYEE** with:

- `employeeId` = CNIC digits only (13 digits)
- `email` = auto `name.cnic@ground.pcb.gov.pk` (not used on mobile)
- `passwordHash` = bcrypt of `IMPORT_DEFAULT_PASSWORD` (default `ChangeMe123!`) — **reset in portal before go-live**

After import, staff sign in on the **mobile app** with **CNIC** + that password (`POST /api/v1/auth/login-mobile`).

---

## Prerequisites

1. **Schema** — migration `20261126120000_regional_ground_staff` applied on the server DB.
2. **`DATABASE_URL`** in `backend/.env` pointing at SQL Server (local or ECS-AIMATIX).
3. Excel file at repo root: `Regional Ground Staff data.xlsx`.

---

## On the server (recommended)

**Always** run commands from `D:\pcb-smart-employee\backend` (not `C:\Users\Administrator`).

From `D:\pcb-smart-employee\backend` (or your deploy path):

```powershell
cd D:\pcb-smart-employee\backend
```

```powershell
# 1) Pull latest code + install deps
npm install

# 2) Apply migration
npx prisma migrate deploy

# 3) Regenerate client
npx prisma generate

# 4) Copy Excel next to repo root or pass full path

# 5) Seed all 16 official PCB regions
npm run seed:regions

# 6) Import staff (optional: set a strong temp password)
$env:IMPORT_DEFAULT_PASSWORD = "ChangeMe123!"
npm run import:ground-staff -- "D:\pcb-smart-employee\Regional Ground Staff data.xlsx"
```

---

## Server troubleshooting (what you may hit)

### `package.json` / ENOENT in `C:\Users\Administrator`

Run `cd D:\pcb-smart-employee\backend` first. Do not paste multi-line blocks that leave PowerShell in `>>` mode — run **one command per line**.

### `P3015` — Could not find `migration.sql`

Prisma sees a folder under `prisma\migrations\` **without** a `migration.sql` file (often an old Postgres migration or half-copied regional migration).

On the server:

```powershell
cd D:\pcb-smart-employee\backend\prisma\migrations
Get-ChildItem -Directory | ForEach-Object {
  $ok = Test-Path (Join-Path $_.FullName "migration.sql")
  [PSCustomObject]@{ Folder = $_.Name; HasMigrationSql = $ok }
}
```

**Fix:** From your laptop, copy the **whole** folder:

`backend\prisma\migrations\`

so the server has exactly:

- `migration_lock.toml` (`provider = "mssql"`)
- `20261126110000_sqlserver_init\migration.sql`
- `20261126120000_regional_ground_staff\migration.sql`

Delete any extra migration **folders** that show `HasMigrationSql = False` (e.g. old `20261125064048_init`) **only if** they were never applied. Then:

```powershell
npx prisma migrate deploy
```

If `20261126110000` is already applied but regional folder was empty, copy only `20261126120000_regional_ground_staff\migration.sql` from the laptop and run `migrate deploy` again.

### `P3018` / error 207 — Invalid column name `cnic`

SQL Server compiled the old migration in **one batch** before the `cnic` column existed. Fix on server:

1. Copy updated `migration.sql` from laptop (uses `GO` batch splits).
2. Mark failed migration rolled back:

```powershell
cd D:\pcb-smart-employee\backend
npx prisma migrate resolve --rolled-back 20261126120000_regional_ground_staff
npx prisma migrate deploy
```

**Or** run `backend\prisma\scripts\recover-regional-migration.sql` in **SSMS** on `pcb_smart_employee`, then:

```powershell
npx prisma migrate resolve --applied 20261126120000_regional_ground_staff
```

### `seed-regions.ts` not found on server

The server backend is **not fully synced** with your laptop. Either:

1. **SSMS (no Node):** run `backend\prisma\scripts\seed-regions.sql` → expect **16** regions.
2. **Copy from laptop** into `D:\pcb-smart-employee\backend\`:
   - `prisma\seed-regions.ts`
   - `prisma\import-ground-staff.ts`
   - `src\domain\pcbRegions.ts`
   - `package.json` (then `npm install` for `xlsx`)

Verify schema: `prisma\scripts\verify-regional-schema.sql`.

### `P1012` — URL must start with `sqlserver://`

Open `D:\pcb-smart-employee\backend\.env` and set:

```text
DATABASE_URL="sqlserver://localhost:1433;database=pcb_smart_employee;user=YOUR_USER;password=YOUR_PASSWORD;encrypt=true;trustServerCertificate=true"
```

- Replace `YOUR_USER` / `YOUR_PASSWORD` with SQL login (URL-encode special characters in the password, e.g. `@` → `%40`).
- Remove any old `postgresql://` line.
- Then: `npx prisma migrate deploy`

### `Missing script: seed:regions`

The server copy is **older than your laptop**. Re-copy from the laptop at least:

- `backend\package.json`
- `backend\prisma\schema.prisma`
- `backend\prisma\seed-regions.ts`
- `backend\prisma\import-ground-staff.ts`
- `backend\prisma\migrations\20261126120000_regional_ground_staff\`
- `backend\src\domain\pcbRegions.ts`

Then `npm install` and `npm run seed:regions`  
**Or** without updating `package.json` yet:

```powershell
npx tsx prisma/seed-regions.ts
```

(Only works if `seed-regions.ts` exists on the server.)

### `Test-Path` Excel → **False**

Copy `Regional Ground Staff data.xlsx` from the laptop repo root to:

```text
D:\pcb-smart-employee\Regional Ground Staff data.xlsx
```

---

## From your laptop (DB reachable on port 1433 / VPN)

```powershell
cd C:\Users\a.rafay\pcb-smart-employee\backend
npm install
npx prisma migrate deploy
npx prisma generate
npm run import:ground-staff
```

Default path: `..\Regional Ground Staff data.xlsx`.

---

## Verify

```powershell
npx prisma studio
```

Or SQL:

- `SELECT COUNT(*) FROM Region;` — expect **16** after `npm run seed:regions` (Excel staff rows cover **15** distinct region labels; **Karachi** is official but may have zero staff in the sheet)
- `SELECT COUNT(*) FROM Venue;` — distinct grounds
- `SELECT COUNT(*) FROM [User] WHERE role = 'EMPLOYEE' AND cnic IS NOT NULL;` — ~**364**

---

## After import (manual in portal)

1. Create **managers** and **regional admins** (not in Excel as roles).
2. Set **managerId** on employees per region.
3. **Reset passwords** — show once to staff (Policy A).
4. Mobile login (phase 2.2): `POST /auth/login-mobile` with CNIC + password.

---

## Re-run import

Safe to run again: updates existing users matched by **CNIC** or **employeeId**; upserts regions and venues.

---

## Portal UI import (later)

Planned: `POST /api/v1/admin/import/ground-staff` + **Import staff** page (super admin). Until then, use this CLI script.