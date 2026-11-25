# PCB Smart Employee

Production-ready employee management and attendance app for the Pakistan Cricket Board.

- **Mobile:** React Native (Expo) + TypeScript
- **Backend:** Node.js (Express) + TypeScript
- **Database:** PostgreSQL + Prisma
- **Auth:** JWT access/refresh tokens, bcrypt passwords

## Monorepo layout

```text
pcb-smart-employee/
  mobile/     Expo app (PCB Smart Employee)
  backend/    Express API
  README.md
```

## Prerequisites

- Node.js 20+
- PostgreSQL 14+
- Expo Go (for device testing) or Android Studio / Xcode simulators

## Backend setup

```bash
cd backend
cp .env.example .env
# Edit DATABASE_URL and JWT secrets in .env

npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

API runs at `http://localhost:4000`.

- Health: `GET /health`
- Versioned API: `/api/v1/*`
- Face stubs: `/api/face/*` (always `501` for now)

### Seed accounts

Password for all seeded users: `Password123!`

| Role     | Email               |
|----------|---------------------|
| Admin    | admin@pcb.gov.pk    |
| Manager  | manager@pcb.gov.pk  |
| Employee | ahmed@pcb.gov.pk    |
| Employee | sara@pcb.gov.pk     |
| Employee | bilal@pcb.gov.pk    |

### Useful backend scripts

```bash
npm run dev            # start API with tsx watch
npm run build          # compile TypeScript
npm run prisma:migrate # run migrations
npm run prisma:seed    # seed admin + sample employees
npm run lint
```

## Mobile setup

```bash
cd mobile
npm install

# Point the app at your API (use your LAN IP for a physical device)
# Windows PowerShell example:
#   $env:EXPO_PUBLIC_API_URL="http://192.168.1.10:4000/api/v1"
#   $env:EXPO_PUBLIC_API_HOST="http://192.168.1.10:4000"

npm start
```

Then press `a` for Android, `i` for iOS, or scan the QR code with Expo Go.

App branding:

- Name: **PCB Smart Employee**
- Logo: `mobile/assets/images/logo.png` (icon, splash, login, header)
- Theme: primary `#004B23`, accent `#C5A059`

## Features

- Login / logout / refresh / change password
- Roles: `ADMIN`, `MANAGER`, `EMPLOYEE` (role-based tabs)
- Profile view/edit + photo upload
- Attendance check-in/out, today status, monthly history
- Leave apply / balance / history; managers & admins approve/reject
- Admin/Manager: employee directory, create/deactivate, attendance reports
- Dashboard: today status, quick check-in/out, leave balance, recent activity

## Face recognition readiness

Not implemented yet. Architecture is prepared:

- Prisma: `faceRegistered`, `faceTemplateId`, `faceRegisteredAt`
- Backend stubs under `backend/src/modules/face/`
- Attendance check-in/out accept optional `faceImage` (ignored while disabled)
- Env flag: `FACE_RECOGNITION_ENABLED=false`
- Mobile flag: `mobile/src/config` → `FACE_RECOGNITION_ENABLED = false`
- Mobile placeholder: `mobile/src/features/face/`

## API response shape

```json
{ "success": true, "message": "…", "data": {} }
```

## License

Internal PCB project.
