# SmartPark — Direct-Access Standalone Web Application

A **zero-backend, direct-access** **Smart Park Maintenance and Complaint Management System**. No Node.js server, no PostgreSQL setup, and no `.env` configuration required — just double-click **`SmartPark-Direct.html`** or host it directly on **GitHub Pages**.

All data and photographs (including mobile camera captures and gallery uploads) persist inside your browser using **IndexedDB** (with automatic `localStorage` fallback).

> **Important Note on Browser-Local Storage:** Because there is no backend server, accounts, complaints, and uploaded photos are stored **locally in the browser/device you use**. Data does not sync between separate phones or computers, and clearing browser site data removes saved records.

---

## Fastest Way to Open (No Installation Needed!)

1. Download or clone this repository:
   - **ZIP:** Open https://github.com/purimetlalaharipriya/Smart-park-manage → green **`<> Code`** → **Download ZIP** → extract.
   - **Git:** `git clone https://github.com/purimetlalaharipriya/Smart-park-manage.git`
2. **Double-click [`SmartPark-Direct.html`](SmartPark-Direct.html)** to open it directly in Chrome, Edge, Firefox, or Safari.
3. Click **Sign In** and use any **One-Click Direct Access** button (or register a new citizen account):

| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@smartpark.demo` | `Admin@1234` |
| **Maintenance Staff 1** | `staff@smartpark.demo` | `Staff@1234` |
| **Maintenance Staff 2** | `priya.staff@smartpark.demo` | `Staff@1234` |
| **Visitor / Citizen** | `citizen@smartpark.demo` | `Citizen@1234` |

*(You can reset all local data back to the initial starter parks, staff, and sample complaints from **Admin → Activity & Alerts → Reset Local Demo Data**.)*

---

## Features Included

- **Green Natural Civic Theme** (`#166534`, `#14532D`, `#22C55E`, `#DCFCE7`, `#F0FDF4`) across every page and mobile view.
- **Public Portal**: City parks directory, park detail pages & maintenance history, and privacy-safe tracking lookup (`SPM-2026-00001` through `SPM-2026-00005` pre-seeded).
- **3 Separate Role Workspaces**:
  - **Visitor / Citizen**: Register, submit complaints with **mobile camera capture** (`capture="environment"`), desktop WebRTC camera modal, or multi-photo gallery upload (JPG/PNG/WEBP, max 5 MB, magic-byte verified), auto tracking ID (`SPM-YYYY-00001`), search own complaints, Before & After slider/side-by-side comparison, notifications, profile.
  - **Maintenance Staff**: View assigned tasks only, accept/start work, upload progress notes & photos, submit completion proof for verification (**cannot close complaints directly**), handle rework requests.
  - **Administrator**: Live KPI cards, Recharts charts (monthly trends, status donut, category bars, park distribution), multi-criteria search/filter, CSV export, assign staff & change priority, review/reject, approve closure or request rework, full Park CRUD & photo uploads, Staff/Visitor/Category management, broadcast notifications, activity logs.

---

## Developer Commands (Optional — Only If Editing Source Code)

```powershell
npm install         # Install dependencies (use npm.cmd on Windows if needed)
npm run dev         # Start local Vite dev server on http://localhost:5173
npm run build       # Type-check, bundle, and regenerate SmartPark-Direct.html
npm run preview     # Preview built bundle
```

For full **Methodology & Architecture Block Diagrams**, see **[METHODOLOGY.md](METHODOLOGY.md)**.

## Free Public Hosting via GitHub Pages (Optional)

1. Push/keep this repository on GitHub (set visibility to **Public** if you want a free GitHub Pages URL).
2. Copy `SmartPark-Direct.html` to `docs/index.html` (or configure GitHub Actions to deploy `dist/`).
3. In GitHub → **Settings → Pages → Source**, select your branch/folder and save. Because this app uses `HashRouter` and relative asset paths, all routes work with zero server configuration.
