-- Phase 5: Slack alert integration per organization

alter table public.organizations
  add column if not exists slack_alerts_enabled boolean not null default false,
  add column if not exists slack_webhook_url text;
