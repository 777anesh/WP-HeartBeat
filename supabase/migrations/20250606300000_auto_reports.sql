-- Phase 4: automatic monthly report generation

alter table public.organizations
  add column if not exists auto_reports_enabled boolean not null default true,
  add column if not exists auto_reports_day integer not null default 1
    check (auto_reports_day >= 1 and auto_reports_day <= 28);

alter table public.monthly_reports
  add column if not exists source text not null default 'manual'
    check (source in ('manual', 'auto'));

create index monthly_reports_source_idx
  on public.monthly_reports (organization_id, source, report_period desc);
