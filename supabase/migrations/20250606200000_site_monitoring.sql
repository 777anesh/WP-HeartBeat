-- Phase 2: uptime monitoring, daily PageSpeed snapshots, plugin heartbeats

create type public.uptime_status as enum ('up', 'down', 'unknown');
create type public.check_type as enum ('uptime', 'pagespeed', 'heartbeat');
create type public.check_result as enum ('up', 'down', 'degraded', 'ok');

alter table public.sites
  add column if not exists uptime_status public.uptime_status not null default 'unknown',
  add column if not exists last_uptime_at timestamptz,
  add column if not exists last_pagespeed_at timestamptz,
  add column if not exists last_performance_score integer,
  add column if not exists plugin_last_seen_at timestamptz,
  add column if not exists plugin_version text;

create table public.site_checks (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  check_type public.check_type not null,
  result public.check_result not null,
  response_time_ms integer,
  status_code integer,
  details jsonb,
  created_at timestamptz not null default now()
);

create index site_checks_site_created_idx
  on public.site_checks (site_id, created_at desc);

create index site_checks_type_created_idx
  on public.site_checks (check_type, created_at desc);

alter table public.site_checks enable row level security;

create policy "site_checks_select_member"
  on public.site_checks for select
  using (
    site_id in (
      select id from public.sites
      where organization_id = public.get_user_organization_id()
    )
  );

create policy "site_checks_admin_all"
  on public.site_checks for all
  using (
    public.is_admin()
    and site_id in (
      select id from public.sites
      where organization_id = public.get_user_organization_id()
    )
  )
  with check (
    public.is_admin()
    and site_id in (
      select id from public.sites
      where organization_id = public.get_user_organization_id()
    )
  );

-- Backfill plugin secrets for existing sites
update public.sites
set plugin_secret = encode(gen_random_bytes(32), 'hex')
where plugin_secret is null;
