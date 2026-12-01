# PCB Smart Employee

Employee management, admin web portal, and mobile attendance for the Pakistan Cricket Board.

- **Portal:** React + Vite + TypeScript (admin only)
- **Mobile:** React Native (Expo) + TypeScript
- **Backend:** Node.js (Express) + TypeScript
- **Database:** SQL Server + Prisma (production on ECS-AIMATIX)
- **Auth:** JWT access/refresh tokens, bcrypt passwords

## Monorepo layout

```text
pcb-smart-employee/
  portal/     Admin web portal (users, manager assignment)
  mobile/     Expo app (PCB Smart Employee)
  backend/    Express API
  docs/       Server deployment notes (no secrets)
  SmartSWM/   Reference only — do not modify
```

Production deployment steps: [docs/SERVER_SETUP.md](docs/SERVER_SETUP.md)

## Prerequisites

- Node.js 20+
- SQL Server 2019+ (or Express) on the deploy host
- Expo Go (device testing) or Android Studio / Xcode simulators

## Backend setup

```bash
cd backend
cp .env.example .env
# Edit DATABASE_URL, JWT secrets, CORS_ORIGIN, UPLOAD_ROOT in .env only (never commit)

npm install
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

API: `http://localhost:4000` — health `GET /health`, API `GET /api/v1/*`

### Seed accounts

Default password (change after first login): `Password123!`

| Role     | Email               |
|----------|---------------------|
| Admin    | admin@pcb.gov.pk    |
| Manager  | manager@pcb.gov.pk  |
| Employee | ahmed@pcb.gov.pk    |

Sample employees are assigned to the seeded manager via `managerId`.

## Admin portal

```bash
cd portal
cp .env.example .env
# VITE_API_URL=http://localhost:4000/api/v1

npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`). **Only `ADMIN` role** can sign in.

Portal features (Phase 1):

- User list / search / filter by role
- Create & edit users, assign **manager** to employees
- Admin password reset & deactivate user

## Mobile setup

```bash
cd mobile
npm install

# Point the app at your API (LAN IP for a physical device)
# $env:EXPO_PUBLIC_API_URL="http://YOUR_HOST:4000/api/v1"

npm start
```

Theme: primary `#004B23`, accent `#C5A059`

## Roles (app + API)

| Role      | Portal | Mobile |
|-----------|--------|--------|
| ADMIN     | Full HR admin | Own + all users attendance/face (API) |
| MANAGER   | — | Own + direct reports |
| EMPLOYEE  | — | Self only |

Team membership uses `User.managerId` (not department alone).

## Attendance (Phase 1 API)

Check-in/out accepts optional `latitude`, `longitude`, and `markedForUserId` for admin/manager marking a team member.

## Face recognition

Planned next: Python face service + `D:\pcb-smart-employee\App_Data\uploads` (SmartSWM pattern). Stubs remain until `FACE_RECOGNITION_ENABLED=true`.

## API response shape

```json
{ "success": true, "message": "…", "data": {} }
```

## License

Internal PCB project.