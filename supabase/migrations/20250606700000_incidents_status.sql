-- v3: uptime incidents + public status page toggle

alter table public.organizations
  add column if not exists status_page_enabled boolean not null default true;

create table public.uptime_incidents (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_seconds integer,
  created_at timestamptz not null default now()
);

create index uptime_incidents_site_started_idx
  on public.uptime_incidents (site_id, started_at desc);

create index uptime_incidents_org_idx
  on public.uptime_incidents (organization_id, started_at desc);

create index uptime_incidents_open_idx
  on public.uptime_incidents (site_id)
  where ended_at is null;

alter table public.uptime_incidents enable row level security;

create policy "uptime_incidents_select_member"
  on public.uptime_incidents for select
  using (
    organization_id = public.get_user_organization_id()
  );

create policy "uptime_incidents_admin_all"
  on public.uptime_incidents for all
  using (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  )
  with check (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  );
