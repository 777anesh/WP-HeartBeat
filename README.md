# WP Client Monitor

WordPress Site Intelligence — monitor Upwork client sites (uptime, performance, SEO, monthly reports).

**Separate from WPOPS.** Project root: this folder.

## Design

- **Canonical UI:** [`design/mockups/final-design.png`](design/mockups/final-design.png)
- **Logo:** [`design/logo.png`](design/logo.png)
- Archive mockups: `design/mockups/site-pulse-dashboard-mockup*.png`

## Config

- Secrets: `.env.local` at project root (never commit)
- Template: `.env.example`
- Next.js reads `apps/web/.env.local` (copy from root)

## Run locally (Phase 0)

```bash
npm install
npm run dev
```

See [`docs/SETUP.md`](docs/SETUP.md) for Supabase migrations and first admin user.

## Build phases

| Phase | Focus |
|-------|--------|
| 0 | Scaffold, Supabase, auth |
| 1 | Monthly PDF report engine (manual generate) |
| 2 | WP Heartbeat plugin + uptime cron + daily PageSpeed + SMTP/in-app alerts |
| 3 | Portal UI (matches final-design) |
| 4 | Auto monthly reports (cron + email/in-app notify) |
| 5 | Slack alerts (webhook per org) |
| 6 | Form monitoring (CF7 / WPForms via WP Heartbeat) |
| v2 | Team, clients, settings, white-label, site CRUD, uptime/performance pages |
| v3 | Code narratives, landing page, public status, uptime incidents |

## Open in Cursor

**File → Open Folder** → `C:\Users\Pc\Desktop\wp-client-monitor`

Then use the prompt in [`docs/START-PROMPT.md`](docs/START-PROMPT.md).
