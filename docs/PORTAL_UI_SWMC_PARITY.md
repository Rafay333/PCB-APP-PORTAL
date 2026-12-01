# PCB Admin Portal — SmartSWM (SWMC) UI Parity

**Goal:** Same **layout, patterns, and professional feel** as `SmartSWM/SmartSWM` Razor portal, with **PCB branding** (green `#004B23`, gold `#C5A059`, PCB logos).  
**Reference only:** read `SmartSWM/` — do not edit it.  
**Tech:** React + Vite in `portal/` (not Razor), same visual language.

---

## 1. Shell layout (mirror `_Layout.cshtml`)

SmartSWM uses `swm-shell`: **fixed left sidebar (260px)** + **main column** (topbar + content + footer).

```text
┌─────────────────────────────────────────────────────────────┐
│ [PCB logo]  PCB Smart Employee          [user chip] [Out] │  ← swm-topbar
│             Regional ground staff portal                     │
├──────────┬──────────────────────────────────────────────────┤
│ Dashboard│  Page title (h1) + page lead (subtitle)          │
│ Regions  │  ───────────────────────────────────────────── │
│ Venues   │  page-actions (lead + primary/outline buttons)   │
│ HR       │  panel / table-wrap / kpi-grid                   │
│ Attend.  │                                                  │
│ Faces    │                                                  │
│ Import   │                                                  │
│ Settings▾│                                                  │
│──────────│                                                  │
│ signed in│  © PCB · Powered By Aimatix                      │
└──────────┴──────────────────────────────────────────────────┘
   swm-sidebar (dark green gradient)              swm-content
```

### React structure (target)

| SmartSWM class | PCB component |
|----------------|----------------|
| `.swm-shell` | `AppShell` |
| `.swm-sidebar` | `Sidebar` |
| `.swm-brand` | Logo + “PCB Smart Employee” + role subtitle |
| `.swm-nav` / `.swm-nav-link` | `NavItem` with Bootstrap Icons |
| `.swm-nav-group` / `.swm-nav-sub` | Settings submenu (Users only for PCB) |
| `.swm-sidebar-foot` | Signed-in name + region + role |
| `.swm-topbar` | `TopBar` — title from route, page lead |
| `.swm-content` | `<Outlet />` |
| `.swm-footer` | Footer line (PCB copyright) |
| Collapse toggle | `swm-menu-toggle` — collapse sidebar to icons |

**Mobile:** `swm-sidebar-backdrop` + overlay (same as SWMC `site.js` behavior).

---

## 2. Design tokens — SWMC → PCB

Map `site.css` / `swm-design.css` variables:

| SWMC token | SWMC value | PCB token | PCB value |
|------------|------------|-----------|-----------|
| `--swm-sidebar` | `#10281f` | `--pcb-sidebar` | `#002a14` (darker PCB green) |
| `--swm-accent` | `#1f7a4d` | `--pcb-accent` | `#004B23` |
| `--swm-accent-2` | `#0f5132` | `--pcb-accent-2` | `#003318` |
| Active nav glow | `#3ecf8e` | `--pcb-nav-glow` | `#C5A059` (gold inset bar) |
| `--swm-bg` | `#edf3ef` | `--pcb-bg` | `#f4f7f5` |
| `--swm-panel` | `#ffffff` | `--pcb-panel` | `#ffffff` |
| `--swm-ink` | `#183027` | `--pcb-ink` | `#0f1f14` |
| `--swm-muted` | `#5f7469` | `--pcb-muted` | `#5a6e63` |
| `--swm-line` | `#d7e3db` | `--pcb-line` | `#d6e4db` |
| Primary button | `.btn-swm` | `.btn-pcb` | Green fill, white text |
| Secondary | `.btn-outline-secondary` | Same pattern | Gray outline |

**Font:** SWMC uses Source Sans 3 +Segoe; PCB portal: **Source Sans 3** (same as SWMC) or Segoe UI.

**Body background:** Same radial green wash as SWMC:

```css
background: radial-gradient(circle at top left, rgba(0, 75, 35, 0.1), transparent 35%),
  linear-gradient(180deg, #f5faf6 0%, var(--pcb-bg) 100%);
```

---

## 3. Module map — SWMC menu → PCB menu

| SWMC module | PCB module | Who sees it |
|-------------|------------|-------------|
| Dashboard | **Dashboard** | Super + Regional admin |
| Vehicles, Containers, PED, Complaints | *(none)* | — |
| **HR** (`/Employees`) | **HR / Staff** | Super + Regional admin |
| **Field Ops → Attendance** | **Attendance** (view/export) | Super + Regional admin |
| Settings → **Users & access** | **Users & access** | Super; Regional (scoped) |
| **Zones** | **Regions** | Super admin only |
| *(UC/Contractor)* | **Venues (grounds)** | Super all; Regional own region |
| — | **Face gallery** (phase 3) | Like SWMC face photos |
| — | **Import staff** (Excel) | Super admin only |

**Settings group** (collapsible, like SWMC):

- Users & access  
- Regions (super only)  
- *(optional)* System flags (face on/off)

---

## 4. Page patterns (copy structure, not CDA copy)

### 4.1 `page-actions` (every list page)

From `Employees/Index.cshtml`:

- Left: **muted lead** sentence (what this screen does).
- Right: **button group** — outline secondary + primary `.btn-pcb`.
- Example HR: “Filter by region, venue, role. **CNIC** is unique.”
- Buttons: `Attendance` (outline), `Import` (outline, super), `Add staff` (primary).

### 4.2 Filters row

Bootstrap-style `row g-2 align-items-end`:

| SWMC filter | PCB filter |
|-------------|------------|
| Type | Role (Employee / Manager / Regional admin) |
| Zone | **Region** |
| UC | **Venue / Ground** |
| Status | Active / Inactive |
| Search `Q` | Name, CNIC, email |

Apply on change or **Filter** button; pagination “Showing X–Y of Z”.

### 4.3 `panel table-wrap`

- White card, light border, shadow `swm-shadow-sm`.
- Table: striped optional; sortable headers later.
- Columns HR: Name, CNIC, Designation, Region, Venue, Manager, Face enrolled, Status, Actions.

### 4.4 Dashboard `kpi-grid` + `kpi-card`

From SWMC Dashboard + Field Attendance:

| KPI (super) | KPI (regional) |
|-------------|----------------|
| Staff in system | Staff in region |
| Present today | Present today (region) |
| Face enrolled % | Same scoped |
| Regions count | Venues count |

Optional hero strip (PCB stadium/cricket image instead of `dash-hero-exact.jpg`).

### 4.5 Attendance page (mirror `Field/Attendance.cshtml`)

- Lead: “Marked from mobile (face / GPS). **View and export only.**”
- **Suspicious** button (red badge count) — phase 3.
- Date range, region, venue filters.
- KPI row: Rows, Present, Absent, Verified.
- Table: employee, date, check-in/out, coordinates, supervisor, suspicious flag.
- Photo modal on row click (SWMC pattern).

### 4.6 Create / Edit (`Employees/Create.cshtml` pattern)

- Two-column form in `panel`.
- Sections: Identity (name, CNIC), Assignment (region, venue, manager), Access (email, role, password assign).
- **One-time credential modal** after save (PCB policy A).

---

## 5. Login page (mirror `_LoginLayout` + `login.css`)

SWMC: centered card on green gradient background.

**PCB login:**

- Full-viewport gradient (PCB deep green, like mobile login).
- Center card: PCB logo, “PCB Admin Portal”, subtitle.
- Email + password + **Remember me**.
- Primary gold-bordered or green **Sign in** button.
- No CDA logo — use `portal/public/pcb-logo.png` from mobile assets.

---

## 6. Icons & libraries

| SWMC | PCB portal |
|------|------------|
| Bootstrap 5 + Bootstrap Icons | **Same** — `bootstrap` + `bootstrap-icons` npm (or CDN) |
| jQuery (minimal) | React state; no jQuery |
| `site.js` sidebar toggle | React hook + CSS `.sidebar-collapsed` |

---

## 7. Role-based nav (like `CanAccessModule`)

| Module key | SUPER_ADMIN | REGION_ADMIN |
|------------|-------------|----------------|
| dashboard | ✓ | ✓ |
| regions | ✓ | — |
| venues | ✓ | ✓ (own) |
| hr | ✓ | ✓ (own) |
| attendance | ✓ | ✓ (own) |
| faces | ✓ | ✓ (own) |
| import | ✓ | — |
| users | ✓ | ✓ (own) |

Hide nav items the role cannot access (SWMC server-side; PCB client + API 403).

---

## 8. Assets checklist

Copy into `portal/public/`:

- PCB header logo (transparent/on-dark)
- Optional dashboard hero (cricket ground)
- Favicon

Do **not** copy CDA/Pak Altas logos from SmartSWM.

---

## 9. Implementation phases (UI only)

| Step | Deliverable |
|------|-------------|
| **UI-1** | `pcb-swm.css` — tokens + shell, sidebar, topbar, footer (port of `site.css` core) |
| **UI-2** | `AppShell` + collapsible sidebar + nav by role |
| **UI-3** | Login page SWMC-style |
| **UI-4** | Dashboard kpi-grid |
| **UI-5** | HR list (filters + table) like Employees/Index |
| **UI-6** | Staff create/edit like `_EmployeeForm` |
| **UI-7** | Attendance view like Field/Attendance |
| **UI-8** | Regions + Venues admin tables |

Wire to existing `/api/v1` as backend features land (REGIONAL_DESIGN phases 2.x).

---

## 10. What stays different from SWMC

| SWMC | PCB |
|------|-----|
| Cookie session | JWT + refresh |
| Razor Pages | React Router |
| CDA waste modules | Regions, venues, cricket ground staff |
| CNIC login on portal | **Email** on portal; **CNIC** on mobile only |

Visual shell and HR/Attendance **should feel the same** as SWMC when side by side — only colors, logos, and menu items change.

---

*Use this document with [REGIONAL_DESIGN.md](./REGIONAL_DESIGN.md) for behavior and [SERVER_SETUP.md](./SERVER_SETUP.md) for deploy.*