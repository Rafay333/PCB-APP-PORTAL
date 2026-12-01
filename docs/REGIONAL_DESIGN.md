# PCB Smart Employee — Regional Ground Staff (Design)

**Status:** Approved for build — roles, auth, and password policy locked  
**Data source:** `Regional Ground Staff data.xlsx` (~364 staff, **16 PCB regions** official; Excel lists **15** row values — `DM Jamali` → Dera Murad Jamali; **Karachi** has no rows yet)  
**UI reference:** SmartSWM portal — **same shell, tables, KPIs, login** → see **[PORTAL_UI_SWMC_PARITY.md](./PORTAL_UI_SWMC_PARITY.md)**; **PCB** green `#004B23`, gold `#C5A059`, PCB logos  
**Do not modify:** `SmartSWM/` folder  

### Decisions log (confirmed)

| Topic | Decision |
|--------|----------|
| Super vs regional admin | Super → **all regions**; Regional admin → **one region only** |
| Password storage | **Policy A** — bcrypt hash in DB; admins **assign** password on create/reset; show **once** in portal |
| Portal login | **Email + password** (`SUPER_ADMIN`, `REGION_ADMIN`) |
| Mobile login | **CNIC + password** (all mobile roles) |
| Remember me | **Yes** — working on mobile and portal (see §7) |
| Public port | Deferred until portal + DB design complete |

---

## 1. Role model (confirmed)

| Role | Code | Portal | Mobile | Region scope |
|------|------|--------|--------|----------------|
| **Super administrator** | `SUPER_ADMIN` | Yes | Yes (optional) | **All regions** |
| **Regional administrator** | `REGION_ADMIN` | Yes | Optional | **One assigned region only** — full power inside that region |
| **Manager** | `MANAGER` | No | Yes | One region; team via `managerId` |
| **Employee** | `EMPLOYEE` | No | Yes | One region; self only |

**Regional admin does not** see or manage users, attendance, or faces in other regions.

**Super admin** sees everything: all regions, cross-region reports, create regional admins, assign regions.

### Permission matrix (summary)

| Action | Super admin | Regional admin | Manager | Employee |
|--------|-------------|----------------|---------|----------|
| List/create regions | Yes | No | No | No |
| Users in own region | Yes | Yes | Team only | Self |
| Users in other regions | Yes | **No** | No | No |
| Assign regional admin | Yes | No | No | No |
| Assign manager / employee | Yes | Yes (same region) | Create employee under self (policy TBD) | No |
| Face register | All in scope | All in region | Self + direct reports | Self |
| Attendance mark | All in scope | All in region | Self + direct reports | Self |
| View attendance / photos | All in scope | Region only | Team + self | Self |
| Reset user password | Super: all; Regional: same region | Same region | No (or self change-password) | Self change-password |

---

## 2. Domain from Excel

**Columns (ground staff sheet):**

| Excel column | System field |
|--------------|--------------|
| Sr# | Import row order (not stored as PK) |
| Name | `User.fullName` |
| CNIC | `User.cnic` (unique) |
| Deslgnatlon | `User.designation` |
| Region | `Region.name` → `User.regionId` |
| Ground / Venue | `Venue.name` → `User.venueId` (optional) |

**Regions (16 — official PCB list):**

1. Quetta  
2. Dera Murad Jamali *(Excel: `DM Jamali`)*  
3. Karachi  
4. Hyderabad  
5. Larkana  
6. Multan  
7. Bahawalpur  
8. Lahore  
9. Faisalabad  
10. Rawalpindi  
11. Islamabad  
12. Sialkot  
13. Peshawar  
14. Abbottabad  
15. FATA  
16. Azad Jammu Kashmir (AJK) *(Excel: `AJK`)*  

Canonical codes live in `backend/src/domain/pcbRegions.ts`. Run `npm run seed:regions` after migrate to insert all 16 even before staff import.

**Rough counts:** Islamabad 35, FATA 30, Peshawar 30, … (364 rows total).

**Import rules (phase 2):**

1. Upsert all `Region` rows.
2. Upsert `Venue` per distinct `(region, Ground / Venue)`.
3. Create `User` rows as `EMPLOYEE` with CNIC, designation, region, venue.
4. **Managers / regional admins** are not in Excel as roles — created manually in portal after import (or second sheet later).
5. Every user has **unique `cnic`** (mobile login) and **`email`** (portal users must have real or assigned email for admins).
6. Default mobile password: **assigned in portal** when user is created or reset (never stored in clear in DB).

---

## 3. Database design (target Prisma / SQL Server)

### 3.1 New entities

```text
Region
  id            UUID
  code          String   unique slug e.g. "FATA", "LAHORE"
  name          String   display e.g. "FATA", "Lahore"
  isActive      Boolean
  createdAt, updatedAt

Venue
  id            UUID
  regionId      UUID     FK → Region
  name          String   e.g. "Bajour Sports Complex"
  isActive      Boolean
  @@unique([regionId, name])
```

### 3.2 User (extend current model)

```text
User
  ... existing (email, employeeId, passwordHash, role, managerId, face*, etc.)
  regionId      UUID?    required for REGION_ADMIN, MANAGER, EMPLOYEE
  venueId       UUID?    optional link to ground
  cnic          String?  unique (13-digit formatted or normalized)
  employeeId    keep     can map from CNIC or PCB-REG-xxx generated on import
```

**Role values (string in DB):** `SUPER_ADMIN`, `REGION_ADMIN`, `MANAGER`, `EMPLOYEE`  
(migrate existing `ADMIN` → `SUPER_ADMIN` in seed/migration script)

**Constraints:**

- `REGION_ADMIN`, `MANAGER`, `EMPLOYEE` → `regionId` required.
- `SUPER_ADMIN` → `regionId` null.
- `managerId` → manager must share same `regionId` as employee.
- `REGION_ADMIN` cannot have `managerId` (optional business rule).

### 3.3 Attendance / face (unchanged direction, add scope)

- Attendance rows stay per `userId`; API filters via `user.regionId`.
- Future `FaceAttendanceTrack` → include `regionId` snapshot for reports.

### 3.4 ER (conceptual)

```mermaid
erDiagram
  Region ||--o{ Venue : has
  Region ||--o{ User : assigns
  Venue ||--o{ User : works_at
  User ||--o{ User : manages
  User ||--o{ Attendance : has
```

---

## 4. API design (modules)

Base: `/api/v1` (same as today).

| Module | New / change |
|--------|----------------|
| `auth` | `POST /auth/login` (email), `POST /auth/login-mobile` (CNIC); JWT payload includes `role`, `regionId`, `regionName` |
| `regions` | CRUD regions — **SUPER_ADMIN** only |
| `venues` | List/create by region — super all; regional admin own region |
| `users` | All list/create/update scoped by region; `regionId` on create; manager picker same region |
| `attendance` | Reports filter `regionId`, `venueId`, date range |
| `face` | Enroll/view scoped (phase 3) |
| `import` | `POST /admin/import/ground-staff` — super only, from Excel path or upload |

**Middleware:** `resolveRegionScope(actor)` → `{ allRegions: boolean, regionId?: string }` applied to every mutating/list handler.

---

## 5. Admin portal (same as SmartSWM / SWMC)

**Full UI spec:** [PORTAL_UI_SWMC_PARITY.md](./PORTAL_UI_SWMC_PARITY.md)

- **Shell:** `swm-shell` — dark green sidebar 260px, glass topbar, footer “Powered By Aimatix”.
- **CSS:** Port SWMC `site.css` + `swm-design.css` patterns → `pcb-swm.css` with PCB tokens.
- **Pages:** Same as SWMC **Dashboard**, **HR (Employees)**, **Field → Attendance**, **Settings → Users**; replace Zones→**Regions**, UC→**Venues**.
- **Components:** `page-actions`, `panel table-wrap`, `kpi-grid`, filter row, `btn-pcb` (= `btn-swm`).
- **Login:** SWMC `login.css` layout; PCB logo and colors.

### 5.2 Routes (portal)

| Route | Super admin | Regional admin |
|-------|-------------|----------------|
| `/login` | Yes | Yes |
| `/dashboard` | All-region KPIs | Single-region KPIs |
| `/regions` | List/manage | Hidden or read-only own region name |
| `/venues` | All | Own region only |
| `/users` | Filter by region | Own region only |
| `/users/new` | Pick region | Region fixed |
| `/attendance` | Filter region | Own region (phase 2) |
| `/faces` | Gallery by region | Own region (phase 3) |
| `/import` | Excel import | No |

### 5.3 Portal login screen (professional)

- PCB logo, green header band, gold accent on primary button.
- Fields: **Email**, **Password**, **Remember me** checkbox.
- Roles allowed: `SUPER_ADMIN`, `REGION_ADMIN` only (API returns 403 message for manager/employee).
- After login: super admin → region filter on all screens; regional admin → region name shown in header, no region switcher.

---

## 6. Mobile app

| Role | Home / HR |
|------|-----------|
| Super admin | Roster by region (picker) → register face / attendance for selected user |
| Regional admin | Full region roster (same as super but one region) |
| Manager | **My team** only (same `managerId` tree) |
| Employee | Self face + attendance |

**Login screen (professional, already styled PCB):**

- Field label **CNIC** (format `#####-#######-#` or digits only; API normalizes).
- **Password** (assigned by admin).
- **Remember me** — persists **CNIC only** + refresh token (see §7); **never** store password on device.
- Remove temporary `bypassLogin` once API is wired.

**Profile:** region + venue + designation badge from API.

Copy PCB screens in `mobile/`; add roster API `GET /users/my-team` with region scope.

---

## 7. Authentication, passwords, and Remember me (Policy A — locked)

### 7.1 Password policy (approved)

| Rule | Detail |
|------|--------|
| Database | `User.passwordHash` only — **bcrypt** (12 rounds), **no plaintext** |
| Who sets password | **Super admin / Regional admin** in portal on create or reset |
| Admin UX | After save: modal **“Copy credentials”** — shows email (portal users) or CNIC (all users) + **password once**; checkbox “I have shared this with the user” |
| Regenerate | Optional **Generate** button (12-char, letters + numbers) before save |
| Recovery | Admin **reset password** only — cannot “view” old password |
| User change | Mobile: **Settings → Change password** (current + new); invalidates refresh tokens |

Admins **assign** passwords; users never pick initial password unless admin leaves manual entry.

### 7.2 Two login channels

```mermaid
flowchart LR
  subgraph portal [Admin portal]
    PE[Email + password]
  end
  subgraph mobile [Mobile app]
    PC[CNIC + password]
  end
  API[POST /api/v1/auth/*]
  PE --> API
  PC --> API
```

| Client | Endpoint | Body | Allowed roles |
|--------|----------|------|----------------|
| Portal | `POST /auth/login` | `{ email, password }` | `SUPER_ADMIN`, `REGION_ADMIN` |
| Mobile | `POST /auth/login-mobile` | `{ cnic, password }` | All active roles with `cnic` |

**CNIC normalization:** strip dashes/spaces; store canonical formatted optional; lookup by normalized unique key `cnicNormalized`.

### 7.3 JWT session (both clients)

- Access token ~15m, refresh token ~7d (existing).
- Payload: `sub`, `email`, `role`, `regionId` (for scope).
- Refresh rotation on use (existing behavior).

### 7.4 Remember me — mobile (must work)

| Remember me | Behavior |
|-------------|----------|
| **Checked** | On success: save `refreshToken` in **SecureStore** (existing); save **CNIC** in SecureStore for prefilling login; flag `remember=1` |
| **Unchecked** | Clear remembered CNIC; on logout clear tokens |
| **Not stored** | Password — **never** |
| **App restart** | `hydrate()`: if refresh valid → `GET /users/me` → home; else show login with CNIC prefilled if remember was on |

Implementation map (phase 2.6):

- Wire `LoginScreen` to `authStore.login(cnic, password)` via mobile endpoint.
- On load: `getRememberMe()` → prefill CNIC, set checkbox.
- On success: `setRememberMe(remember, cnic)`.

### 7.5 Remember me — portal (must work)

| Remember me | Behavior |
|-------------|----------|
| **Checked** | `localStorage`: `pcb_portal_remember=1`, `pcb_portal_email` (email only); keep refresh token (existing `pcb_portal_refresh`) |
| **Unchecked** | Clear email + refresh on logout |
| **Not stored** | Password |
| **Return visit** | Prefill email; silent refresh if refresh token valid |

### 7.6 Portal user create / reset (password assignment)

**Create user form:**

- Required: role, region (if not super), name, CNIC, email (required for `REGION_ADMIN`; required for managers; employees need CNIC, email optional but recommended).
- **Password:** required on create; optional **Generate secure password**.
- On 201: show **one-time dialog** with credentials for admin to share.

**Reset password (admin):**

- Same one-time dialog after `POST /users/:id/reset-password`.

### 7.7 Security notes for stakeholders

- Hashed passwords protect 364+ staff if a DB backup leaks.
- “Assign password” is satisfied by **admin-set + show once**, not by reading password from SQL.
- Failed login: generic message; rate limit on auth routes (existing).

---

## 8. Build phases (what to do in order)

| Phase | Deliverable |
|-------|-------------|
| **2.1** | Prisma migration: `Region`, `Venue`, `User.regionId`, `cnic`, roles `SUPER_ADMIN` / `REGION_ADMIN` |
| **2.2** | Region scope in `users.service`, `attendance.service`, auth payload |
| **2.3** | Excel import script + super-admin import page |
| **2.4** | Portal shell v2: sidebar, PCB theme, role-based menu |
| **2.5** | Portal: regions, venues, users (regional admin scoped) |
| **2.6** | Mobile: CNIC login, remember me, remove bypass; team roster + role gates |
| **2.7** | Portal: remember me, password-generate + one-time credential dialog |
| **3.0** | Face + D:\ storage + attendance map in portal |
| **4.0** | Single public port / IIS (when IT ready) — out of scope until asked |

---

## 9. What Phase 1 already gives you

- SQL Server on server, seed users, API `/health`
- Basic portal: user CRUD + manager assignment (flat roles)
- **Next:** replace `ADMIN` with `SUPER_ADMIN`, add region dimension and regional admin login

---

## 10. Remaining open items

1. **employeeId on import:** CNIC digits only vs `PCB-{regionCode}-{sr}`?  
2. **Managers after import:** manual only in portal, or auto-flag designations containing `Curator`?  
3. **Regional admin email:** one per region from HR list, or create as needed?

---

## 11. Visual system (portal + mobile alignment)

| Token | Value | Usage |
|-------|--------|--------|
| Primary green | `#004B23` | Headers, sidebar, primary buttons |
| Accent gold | `#C5A059` | Highlights, badges, active nav |
| Deep green (mobile login) | `#0B5C35` | Mobile gradients (already in app) |
| Surface | `#F4F7F5` | Page background |
| Error | `#9B1C1C` | Validation, alerts |

**Typography:** system UI / Segoe; clear hierarchy (page title 24px, table 14px).  
**Components:** data tables with striped rows, gold status badges for roles, green CTA.  
**Logos:** PCB mark top-left portal; mobile login logo as today.

---

*Blueprint for regional PCB ground staff. Build order: phases 2.1 → 2.7, then 3.0 face. Auth policy A and dual login are mandatory in phase 2.*