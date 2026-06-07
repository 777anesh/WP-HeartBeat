-- v2: clients, team, org settings, white-label, site client assignment

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  email text,
  company text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clients_organization_idx on public.clients (organization_id);

alter table public.sites
  add column if not exists client_id uuid references public.clients (id) on delete set null;

create index sites_client_idx on public.sites (client_id);

alter table public.organizations
  add column if not exists timezone text not null default 'UTC',
  add column if not exists site_limit integer not null default 30
    check (site_limit >= 1 and site_limit <= 500),
  add column if not exists plan_name text not null default 'Agency Plan',
  add column if not exists alert_email_enabled boolean not null default true,
  add column if not exists white_label_enabled boolean not null default false,
  add column if not exists brand_name text,
  add column if not exists brand_logo_url text,
  add column if not exists support_email text;

create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

alter table public.clients enable row level security;

create policy "clients_select_member"
  on public.clients for select
  using (organization_id = public.get_user_organization_id());

create policy "clients_admin_all"
  on public.clients for all
  using (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  )
  with check (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  );

-- Admins can update team member profiles in their org (role, removal)
create policy "profiles_admin_update_org"
  on public.profiles for update
  using (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
    and id <> auth.uid()
  )
  with check (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  );

-- Invite flow: assign org + role from auth user metadata
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  invited_org uuid;
  invited_role public.user_role;
begin
  invited_org := nullif(new.raw_user_meta_data ->> 'organization_id', '')::uuid;
  invited_role := coalesce(
    nullif(new.raw_user_meta_data ->> 'role', '')::public.user_role,
    'member'::public.user_role
  );

  insert into public.profiles (id, email, full_name, organization_id, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    invited_org,
    case when invited_org is not null then invited_role else 'member'::public.user_role end
  );
  return new;
end;
$$;
