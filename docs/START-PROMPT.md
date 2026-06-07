# Start prompt (paste in Agent mode)

Open this folder in Cursor first: `C:\Users\Pc\Desktop\wp-client-monitor`

---

## Execute Phase 0

```
Execute Phase 0 for WP Client Monitor.

Project root: C:\Users\Pc\Desktop\wp-client-monitor
Canonical UI: design/mockups/final-design.png — match in Phase 3
Logo: design/logo.png
Env: .env.local at project root — already configured; do NOT read or log secret values

Scaffold:
- Next.js 14+ App Router in apps/web (TypeScript, Tailwind, shadcn-style components)
- Supabase migrations + RLS skeleton (organizations, profiles, sites)
- Admin auth
- .env.example with: Supabase, PAGESPEED_API_KEY, SMTP_* vars
- .gitignore (.env.local)
- Copy/symlink root .env.local to apps/web/.env.local if needed

Separate from WPOPS. SMTP for email (not Resend). v1 alerts: email + in-app only.

When done, tell me how to run locally and verify.
```

---

## After Phase 0

```
Env is in place. Continue Phase 1 — monthly report engine (PageSpeed + SEO, PDF template, manual generate).
```

---

## After Phase 1

```
Continue Phase 2 — WP Heartbeat WordPress plugin + uptime cron + daily PageSpeed + SMTP + in-app notifications.
```
