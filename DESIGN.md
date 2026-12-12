# ZenSpace — UI & Architecture Notes

## Color Palette
- **Light Background:** `#f7fbf5` / **Surface:** `#ffffff` / **Muted Surface:** `#eef5eb`
- **Dark Background:** `#111a15` / **Surface:** `#18241d` / **Muted Surface:** `#203027`
- **Primary Accent:** `#58cc02` (Hover / Lip: `#46a302`)
- **Secondary Accents:** Blue `#1cb0f6`, Amber `#ff9600`, Coral `#ff4b4b`, Teal `#2bb673`

## Fonts
- **Display:** Nunito / Plus Jakarta Sans
- **Body:** Plus Jakarta Sans
- **Code & Timestamps:** JetBrains Mono

## Database Schema (Neon PostgreSQL)
- `zenspace_users` — user profile, role, workspace, and focus goal preferences (`focus_stats` JSONB)
- `zenspace_tasks` — priority tasks linked to `user_id` (`pending` / `completed`)
- `zenspace_events` — scheduled calendar blocks synced with task deadlines
- `zenspace_notes` — Markdown study/work notes with `tags` (JSONB) and `is_pinned`
