# ZenSpace — Focus, Tasks, Calendar & AI Study Workspace

**ZenSpace** is a full-stack productivity workspace built with **Next.js 14 (App Router)**, **Tailwind CSS**, and **Neon Serverless PostgreSQL** (with an Express REST API structure in `backend/`). It combines daily task tracking, calendar sync, focus timers & alarms, Markdown notes, and an interactive study assistant under user-scoped PostgreSQL persistence.

- **Live Deployment:** https://zenspace-baiust.vercel.app
- **Demo Workspace (1-Click on Login):** `demo@zenspace.app` / `password123`

---

## Core Features

- **Today Dashboard (`/`):** Time-aware greeting, Daily Goal XP bar, Daily Activity Rings (`Tasks`, `Focus`, `Rhythm`), 7-day Weekly Rhythm chart, quick task capture, and pinned notes preview.
- **Focus Timer & Alarms:** Preset focus sprints (`5m`, `15m`, `25m`, `45m`) linked to pending tasks, plus custom alarms with audio chimes and browser notifications.
- **Task Manager (`/tasks`):** Priority filtering (`High`, `Medium`, `Low`), search, status toggle, and modal editing (`TaskModal`, `QuickAddModal`).
- **Calendar Sync (`/calendar`):** Monthly and Weekly views automatically merged with task deadlines via `/api/sync/calendar`.
- **Markdown Notes (`/notes`):** Rich Markdown editing, live preview, `#tag` search, color labels, and pinned dashboard cards.
- **Study Assistant (`/ai` & Quick Assistant):** Supports English, Bengali, and Banglish with workspace actions (creating tasks, events, notes, and timers), file/image attachment, voice I/O, and configurable free/BYOK model backends.
- **Authentication & Themes (`/login`, `/register`):** `bcryptjs` + JWT auth, Light/Dark mode (`ThemeContext`), and 1-click Demo Workspace.

---

## Tech Stack & Database Schema

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js 14 (App Router), React 18, Tailwind CSS, Lucide Icons |
| **API Routes** | Next.js Route Handlers (`frontend/src/app/api/`) & Express (`backend/`) |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) |
| **Auth** | `bcryptjs` + `jsonwebtoken` (JWT Bearer Auth) |
| **Hosting** | Vercel (Root Directory: `frontend`) |

Auto-initialized PostgreSQL tables (`frontend/src/lib/db.js`):
- `zenspace_users`
- `zenspace_tasks`
- `zenspace_events`
- `zenspace_notes`

---

## Local Setup

1. Clone and install frontend dependencies:
   ```bash
   git clone https://github.com/Ifaj-codes/zenspace.git
   cd zenspace/frontend
   npm install
   ```
2. Copy `frontend/.env.example` to `frontend/.env.local` and configure `DATABASE_URL` and `JWT_SECRET` (runs with in-memory fallback locally if `DATABASE_URL` is omitted).
3. Start the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000 in your browser.
