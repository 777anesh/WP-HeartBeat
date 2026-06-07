-- Phase 6: contact form monitoring (CF7 / WPForms inventory via WP Heartbeat plugin)

alter type public.check_type add value if not exists 'form';

create type public.form_plugin as enum ('cf7', 'wpforms', 'other');
create type public.form_status as enum ('ok', 'down', 'unknown');

create table public.monitored_forms (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  external_id text not null,
  name text not null,
  plugin_type public.form_plugin not null default 'cf7',
  page_url text not null,
  status public.form_status not null default 'unknown',
  last_checked_at timestamptz,
  last_error text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, external_id, plugin_type)
);

create index monitored_forms_site_idx on public.monitored_forms (site_id);
create index monitored_forms_status_idx on public.monitored_forms (status);

alter table public.monitored_forms enable row level security;

create policy "monitored_forms_select_member"
  on public.monitored_forms for select
  using (
    site_id in (
      select id from public.sites
      where organization_id = public.get_user_organization_id()
    )
  );

create policy "monitored_forms_admin_all"
  on public.monitored_forms for all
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
