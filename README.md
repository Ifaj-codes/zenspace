# ZenSpace — Smart Focus & Productivity Hub

**ZenSpace** is a universal personal productivity workspace combining tasks, interactive scheduling, Markdown notes, smartwatch-inspired focus telemetry, built-in alarms, and a conversational assistant — backed by **Neon Serverless PostgreSQL** and **Next.js 14**.

---

## Core Features

- **Today Dashboard (`/`):** Time-based greeting, Daily Goal tracker, 3-ring Daily Rings gauge (`Tasks`, `Focus`, `Rhythm`), 7-day Weekly Rhythm wave chart, and Task Balance breakdown.
- **Focus Timer & Alarms:** Preset focus sprints (`5m`, `15m`, `25m`, `45m`) linked directly to pending tasks, plus persistent background alarms with audio chimes and browser notifications.
- **Tasks (`/tasks`) & Calendar (`/calendar`):** Quick task capture, search & filters, Month/Week calendar views synced automatically with task deadlines.
- **Markdown Notes (`/notes`):** Rich Markdown editor, live preview, pinned dashboard cards, and `#tag` filtering.
- **Workspace Assistant (`/ai` & Quick Assistant):** Supports English, Bengali, and Banglish with `Fast`, `Deep Think`, `Web Search`, and `3-AI Council` modes, file/image upload, voice input, live HTML/SVG preview, persistent memory, and workspace automation (`Auto-Run`, alarms, micro-tasks).
- **Persistent Multi-Tenant Backend:** Full **Neon PostgreSQL** schema (`zenspace_users`, `zenspace_tasks`, `zenspace_events`, `zenspace_notes`) with bcrypt password hashing, JWT auth, user-scoped ownership enforcement, and 1-click Demo Workspace (`demo@zenspace.app` / `password123`).

---

## Deploying to Vercel

1. Import this repository into Vercel and set **Root Directory** to `frontend`.
2. Connect **Neon Postgres** (sets `DATABASE_URL`) and configure `JWT_SECRET` in Environment Variables.
3. Deploy — database tables and demo seed initialize automatically on first request.

### Local Development

```bash
cd frontend
npm install
# Configure DATABASE_URL and JWT_SECRET in .env.local (or run without DATABASE_URL for in-memory fallback)
npm run dev
```
