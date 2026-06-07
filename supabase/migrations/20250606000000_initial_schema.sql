-- WP Client Monitor: organizations, profiles, sites, notifications + RLS

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type public.user_role as enum ('admin', 'member');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  role public.user_role not null default 'member',
  full_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type public.site_status as enum ('active', 'paused', 'pending');

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  url text not null,
  status public.site_status not null default 'pending',
  plugin_secret text,
  last_check_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sites_org_url_unique unique (organization_id, url)
);

-- v1 alerts: in-app (+ email via SMTP in app layer)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  site_id uuid references public.sites (id) on delete set null,
  channel text not null default 'in_app' check (channel in ('in_app', 'email')),
  type text not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_profile_unread_idx
  on public.notifications (profile_id, created_at desc)
  where read_at is null;

create index sites_organization_idx on public.sites (organization_id);
create index profiles_organization_idx on public.profiles (organization_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger sites_set_updated_at
  before update on public.sites
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- RLS helpers
-- ---------------------------------------------------------------------------

create or replace function public.get_user_organization_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.sites enable row level security;
alter table public.notifications enable row level security;

-- profiles
create policy "profiles_select_own"
  on public.profiles for select
  using (id = auth.uid());

create policy "profiles_select_org_admins"
  on public.profiles for select
  using (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  );

create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- organizations
create policy "organizations_select_member"
  on public.organizations for select
  using (id = public.get_user_organization_id());

create policy "organizations_admin_all"
  on public.organizations for all
  using (
    public.is_admin()
    and id = public.get_user_organization_id()
  )
  with check (
    public.is_admin()
    and id = public.get_user_organization_id()
  );

-- sites
create policy "sites_select_member"
  on public.sites for select
  using (organization_id = public.get_user_organization_id());

create policy "sites_admin_all"
  on public.sites for all
  using (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  )
  with check (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  );

-- notifications
create policy "notifications_select_own"
  on public.notifications for select
  using (profile_id = auth.uid());

create policy "notifications_update_own"
  on public.notifications for update
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
