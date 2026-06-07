# WP Client Monitor — setup (Phase 0)

## 1. Environment

Copy `.env.example` to `.env.local` at the project root (or use the existing file).
Next.js reads env from `apps/web/.env.local` — a copy is kept in sync from the root file.

Required variables (no secrets in git):

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server/cron only)
- `PAGESPEED_API_KEY`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

## 2. Apply Supabase migrations

Using the [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
cd C:\Users\Pc\Desktop\wp-client-monitor
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Or paste `supabase/migrations/20250606000000_initial_schema.sql` into the Supabase SQL editor and run it.

## 3. Create the first admin user

1. Supabase Dashboard → **Authentication** → **Users** → **Add user** (email + password).
2. SQL editor — create an organization and link the user:

```sql
insert into public.organizations (name, slug)
values ('My Agency', 'my-agency')
returning id;

-- Use the returned org id and the user's auth.users id:
update public.profiles
set organization_id = 'ORG_UUID_HERE',
    role = 'admin',
    full_name = 'Your Name'
where id = 'USER_UUID_HERE';
```

## 4. Run locally

```bash
cd C:\Users\Pc\Desktop\wp-client-monitor
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → sign in → `/admin` dashboard.

## Verify Phase 0

- [ ] Login works with the admin user
- [ ] Non-admin users are redirected from `/admin`
- [ ] Dashboard loads without errors
- [ ] Supabase tables exist: `organizations`, `profiles`, `sites`, `notifications`
- [ ] RLS enabled on all public tables

---

## Phase 1 — Monthly reports

Apply the second migration:

```bash
npx supabase db push
```

Or run `supabase/migrations/20250606100000_monthly_reports.sql` in the SQL editor.

This adds `monthly_reports` table and a private `reports` storage bucket.

### Generate a report manually

1. Sign in → **Sites** (`/admin/sites`)
2. Add a client site URL (must be publicly reachable)
3. Click **Generate report** (runs PageSpeed mobile + desktop + on-page SEO audit)
4. Open **Reports** (`/admin/reports`) and **Download PDF**

Generation takes 30–90 seconds (PageSpeed API latency).

### Verify Phase 1

- [ ] `monthly_reports` table exists
- [ ] `reports` storage bucket exists
- [ ] Report row saved with `pagespeed_data`, `seo_data`, `summary`
- [ ] PDF downloads from `/api/reports/{id}/pdf`

---

## Phase 2 — WP Heartbeat, uptime, alerts

Apply the third migration:

```bash
npx supabase db push
```

Or run `supabase/migrations/20250606200000_site_monitoring.sql` in the SQL editor.

Add to `.env.local`:

```
CRON_SECRET=your-random-secret-here
```

Copy to `apps/web/.env.local` as well.

### Install WP Heartbeat plugin on client WordPress sites

1. Copy `plugins/wp-heartbeat/` to `wp-content/plugins/wp-heartbeat/` on the client site
2. Activate **WP Heartbeat** in WordPress
3. In the portal → **Sites**, copy Portal URL, Site ID, and Plugin Secret
4. WordPress → **Settings → WP Heartbeat** → paste and save
5. Click **Send test heartbeat** — site should show "Plugin connected"

### Cron jobs (uptime + daily PageSpeed)

**Every 5 minutes — uptime:**

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/uptime
```

**Daily — PageSpeed (sites not checked in 24h):**

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/pagespeed
```

On Vercel, `apps/web/vercel.json` defines schedules; set `CRON_SECRET` in project env (Vercel sends it automatically).

### Verify Phase 2

- [ ] `site_checks` table exists; sites have monitoring columns
- [ ] Uptime cron updates `uptime_status` on active sites
- [ ] PageSpeed cron stores daily snapshots
- [ ] Plugin heartbeat updates `plugin_last_seen_at`
- [ ] Down/degraded events create in-app notifications + SMTP emails
- [ ] `/admin/notifications` shows alerts

---

## Phase 3 — Portal UI

No migration required. Restart the dev server after pulling changes.

### Verify Phase 3

- [ ] Dashboard matches `design/mockups/final-design.png` layout (sidebar, stats, sites table)
- [ ] Green brand theme applied across portal
- [ ] Sites table filters (All / Up / Degraded / Down / Disconnected) work
- [ ] Theme toggle (Light / Dark / System) in header
- [ ] All admin pages use sidebar shell

---

## Phase 4 — Auto monthly reports

Apply the fourth migration:

```bash
npx supabase db push
```

Or run `supabase/migrations/20250606300000_auto_reports.sql` in the SQL editor.

Add to `.env.local` (optional, for email links):

```
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Configure auto reports

1. **Reports → Report settings** (`/admin/reports/settings`)
2. Enable automatic monthly reports and set the day of month (1–28)
3. Use **Run auto reports now** to test (generates previous month's PDFs for your org)

### Cron

Runs daily at 8:00 UTC; generates reports during the 7-day window starting on your configured day:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/monthly-reports
```

Force run (ignore schedule):

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" "http://localhost:3000/api/cron/monthly-reports?force=1"
```

### Verify Phase 4

- [ ] `organizations.auto_reports_enabled` and `monthly_reports.source` columns exist
- [ ] Auto cron generates PDFs for active sites (previous month)
- [ ] Reports show **Auto** badge; admins receive in-app + SMTP notification
- [ ] Report settings page saves preferences

---

## Phase 5 — Slack alerts

Apply the fifth migration:

```bash
npx supabase db push
```

Or run `supabase/migrations/20250606400000_slack_alerts.sql` in the SQL editor.

### Configure Slack

1. Create a Slack **Incoming Webhook** for your channel
2. **Settings → Integrations** (`/admin/settings/integrations`)
3. Paste webhook URL, enable alerts, click **Send test message**

Slack mirrors existing alerts: uptime down/recovered, performance degraded, monthly reports ready. Email + in-app still fire.

### Verify Phase 5

- [ ] `organizations.slack_alerts_enabled` and `slack_webhook_url` columns exist
- [ ] Test message appears in Slack
- [ ] Uptime/performance alerts post to Slack when enabled

---

## Phase 6 — Form monitoring

Apply the sixth migration:

```bash
npx supabase db push
```

Or run `supabase/migrations/20250606500000_form_monitoring.sql` in the SQL editor.

### How it works

1. **WP Heartbeat** discovers Contact Form 7 and WPForms on each client site
2. Plugin syncs form inventory hourly to `POST /api/plugin/forms`
3. Portal cron checks form pages every 6 hours (`GET /api/cron/forms`)
4. Down/recovered events alert via in-app, SMTP, and Slack (if enabled)

### Setup on client WordPress

1. Ensure CF7 or WPForms is installed with at least one published form
2. WP Heartbeat → **Sync forms now**
3. Portal → **Forms** (`/admin/forms`) should list discovered forms

### Verify Phase 6

- [ ] `monitored_forms` table exists; `check_type` enum includes `form`
- [ ] Form sync from plugin populates the Forms page
- [ ] Form cron updates status; down forms trigger alerts
- [ ] Sidebar **Forms** nav links to `/admin/forms`

---

## v2 — Team, clients, settings, site management

Apply the v2 migration:

```bash
npx supabase db push
```

Or run `supabase/migrations/20250606600000_v2_management.sql` in the SQL editor.

### New features

| Area | Path | Notes |
|------|------|-------|
| Clients | `/admin/clients` | Group sites under client accounts (admin only) |
| Team | `/admin/team` | Invite members (view) or admins (full access) |
| Settings | `/admin/settings` | Org name, timezone, site limit, email alerts toggle |
| White-label | `/admin/settings/white-label` | Custom sidebar brand name + logo URL |
| Uptime | `/admin/uptime` | Dedicated uptime history page |
| Performance | `/admin/performance` | PageSpeed scores and history |
| Site actions | Sites page / dashboard | Edit, pause, delete, rotate plugin secret |
| Search | Header search bar | Sites, clients, forms |

### Team roles

- **Admin** — full portal access including settings, clients, team, integrations
- **Member** — view dashboard, sites, reports, forms, alerts (read-only)

Invite via **Team** → enter email → Supabase sends invite link.

### Verify v2

- [ ] `clients` table exists; sites have optional `client_id`
- [ ] Organization settings save from `/admin/settings`
- [ ] White-label brand appears in sidebar when enabled
- [ ] Site pause stops uptime/PageSpeed crons for that site
- [ ] Global search returns results for site names

---

## v3 — Narratives, landing page, status & incidents

Apply the v3 migration:

```bash
npx supabase db push
```

Or run `supabase/migrations/20250606700000_incidents_status.sql`.

### What's new

| Feature | Details |
|---------|---------|
| **Smart report narratives** | Code-only month-over-month summaries in PDFs (no LLM API) |
| **Landing page** | Public `/` with pricing packages → Login → `/admin` dashboard |
| **Public status page** | `/status/{org-slug}` — enable in Settings |
| **Uptime incidents** | Grouped down/up events; shown on status page + reports |

### Verify v3

- [ ] `/` shows marketing landing; logged-in users redirect to `/admin`
- [ ] Generate two monthly reports (different months) — PDF has Monthly Summary + What Changed
- [ ] `/status/wpops` (your org slug) shows site uptime
- [ ] Downtime creates rows in `uptime_incidents`
