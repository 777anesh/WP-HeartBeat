-- Phase 1: monthly reports + PDF storage bucket

create type public.report_status as enum ('pending', 'generating', 'completed', 'failed');

create table public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  report_period date not null,
  status public.report_status not null default 'pending',
  pagespeed_data jsonb,
  seo_data jsonb,
  summary jsonb,
  pdf_storage_path text,
  error_message text,
  generated_by uuid references public.profiles (id) on delete set null,
  generated_at timestamptz,
  created_at timestamptz not null default now(),
  constraint monthly_reports_site_period_unique unique (site_id, report_period)
);

create index monthly_reports_org_idx on public.monthly_reports (organization_id, report_period desc);
create index monthly_reports_site_idx on public.monthly_reports (site_id, report_period desc);

alter table public.monthly_reports enable row level security;

create policy "monthly_reports_select_member"
  on public.monthly_reports for select
  using (organization_id = public.get_user_organization_id());

create policy "monthly_reports_admin_all"
  on public.monthly_reports for all
  using (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  )
  with check (
    public.is_admin()
    and organization_id = public.get_user_organization_id()
  );

-- Supabase Storage bucket for generated PDFs (private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'reports',
  'reports',
  false,
  10485760,
  array['application/pdf']
)
on conflict (id) do nothing;

create policy "reports_storage_select_org"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'reports'
    and (storage.foldername(name))[1] = public.get_user_organization_id()::text
  );

create policy "reports_storage_insert_admin"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'reports'
    and public.is_admin()
    and (storage.foldername(name))[1] = public.get_user_organization_id()::text
  );

create policy "reports_storage_update_admin"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'reports'
    and public.is_admin()
    and (storage.foldername(name))[1] = public.get_user_organization_id()::text
  );

create policy "reports_storage_delete_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'reports'
    and public.is_admin()
    and (storage.foldername(name))[1] = public.get_user_organization_id()::text
  );
