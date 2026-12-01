# Where PCB data is stored (server)

Database: **SQL Server** database `pcb_smart_employee` (connection in `backend\.env`).

Upload files: **`UPLOAD_ROOT`** on the server (default `D:\pcb-smart-employee\App_Data\uploads`).

Face ML models (InsightFace **buffalo_l**): `D:\pcb-smart-employee\insightface-models\models\buffalo_l\` (not per-user data).

---

## SQL tables (registration, staff, attendance)

| Table | What it holds |
|-------|----------------|
| **`Region`** | 16 PCB regions (seed/import). |
| **`Venue`** | Ground venues per region (from Excel import). |
| **`User`** | All staff + admins: name, CNIC, email, role, region/venue, **face flags**, paths. |
| **`Attendance`** | Daily check-in/out, **GPS** (`checkInLat`, `checkInLng`, etc.), status, notes. |
| **`RefreshToken`** | Mobile/portal login sessions. |
| **`LeaveBalance`** / **`LeaveRequest`** | Leave module (if used). |
| **`_prisma_migrations`** | Schema version (Prisma). |

### User — face registration (metadata in DB)

| Column | Meaning |
|--------|---------|
| `faceRegistered` | `true` after 3-photo enroll |
| `faceRegisteredAt` | When enrolled |
| `facePhotoPath` | Web path to primary photo e.g. `/uploads/faces/{userId}/image0-….jpg` |
| `faceTemplateId` | e.g. `template.json` when face engine enabled |

### Attendance (per day per user)

| Column | Meaning |
|--------|---------|
| `date` | Calendar day |
| `checkInAt` / `checkOutAt` | Timestamps |
| `checkInLat`, `checkInLng`, `checkOutLat`, `checkOutLng` | GPS from mobile |
| `status` | e.g. `PRESENT` |
| `notes` | Optional |

**Note:** Attendance **photos** at check-in are not stored in DB yet (future verify flow). Only GPS + times today.

---

## Folder paths (pictures on disk)

Base: `D:\pcb-smart-employee\App_Data\uploads` (or your `UPLOAD_ROOT`).

```
uploads/
  faces/
    {user-guid}/           ← one folder per employee (User.id)
      image0-….jpg         ← enrollment photo 1
      image1-….jpg         ← enrollment photo 2
      image2-….jpg         ← enrollment photo 3
      template.json        ← face embedding (512-d avg) when FACE_RECOGNITION_ENABLED=true
  profiles/                ← optional profile photos (portal upload)
```

**URL in portal/mobile:** `http://223.123.65.59:4000` + `facePhotoPath`  
Example: `http://223.123.65.59:4000/uploads/faces/{guid}/image0-123.jpg`

---

## Quick checks (SSMS)

```sql
-- Staff with face enrolled
SELECT id, fullName, cnic, employeeId, faceRegistered, facePhotoPath, faceRegisteredAt
FROM dbo.[User]
WHERE faceRegistered = 1;

-- Today's attendance
SELECT a.date, a.checkInAt, a.checkOutAt, a.checkInLat, a.checkInLng, u.fullName, u.cnic
FROM dbo.Attendance a
JOIN dbo.[User] u ON u.id = a.userId
WHERE a.date = CAST(GETDATE() AS date);

-- Counts
SELECT COUNT(*) AS users FROM dbo.[User];
SELECT COUNT(*) AS face_enrolled FROM dbo.[User] WHERE faceRegistered = 1;
SELECT COUNT(*) AS attendance_rows FROM dbo.Attendance;
```

## Quick checks (PowerShell on server)

```powershell
Get-ChildItem D:\pcb-smart-employee\App_Data\uploads\faces -Recurse -Include *.jpg,template.json | Select-Object FullName, Length, LastWriteTime
```

---

## Related docs

- [SERVER_SETUP.md](SERVER_SETUP.md) — SQL + API
- [FACE_RECOGNITION_SETUP.md](FACE_RECOGNITION_SETUP.md) — face service
- [IMPORT_GROUND_STAFF.md](IMPORT_GROUND_STAFF.md) — Excel → `User` / `Region` / `Venue`