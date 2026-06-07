import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select(
      "id, name, slug, timezone, site_limit, plan_name, status_page_enabled, alert_email_enabled, auto_reports_enabled, auto_reports_day, slack_alerts_enabled, slack_webhook_url, white_label_enabled, brand_name, brand_logo_url, support_email"
    )
    .eq("id", profile.organization_id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Organization not found" }, { status: 404 });
  }

  return NextResponse.json({ settings: data });
}

export async function PATCH(request: Request) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    name?: string;
    timezone?: string;
    site_limit?: number;
    plan_name?: string;
    status_page_enabled?: boolean;
    alert_email_enabled?: boolean;
    auto_reports_enabled?: boolean;
    auto_reports_day?: number;
    slack_alerts_enabled?: boolean;
    slack_webhook_url?: string | null;
    white_label_enabled?: boolean;
    brand_name?: string | null;
    brand_logo_url?: string | null;
    support_email?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    body.auto_reports_day != null &&
    (body.auto_reports_day < 1 || body.auto_reports_day > 28)
  ) {
    return NextResponse.json(
      { error: "auto_reports_day must be between 1 and 28" },
      { status: 400 }
    );
  }

  const updates: Record<string, boolean | number | string | null> = {};
  if (body.name?.trim()) updates.name = body.name.trim();
  if (body.timezone?.trim()) updates.timezone = body.timezone.trim();
  if (body.plan_name?.trim()) updates.plan_name = body.plan_name.trim();
  if (body.site_limit != null) {
    if (body.site_limit < 1 || body.site_limit > 500) {
      return NextResponse.json(
        { error: "site_limit must be between 1 and 500" },
        { status: 400 }
      );
    }
    updates.site_limit = body.site_limit;
  }
  if (typeof body.status_page_enabled === "boolean") {
    updates.status_page_enabled = body.status_page_enabled;
  }
  if (typeof body.alert_email_enabled === "boolean") {
    updates.alert_email_enabled = body.alert_email_enabled;
  }
  if (typeof body.white_label_enabled === "boolean") {
    updates.white_label_enabled = body.white_label_enabled;
  }
  if (body.brand_name !== undefined) updates.brand_name = body.brand_name?.trim() || null;
  if (body.brand_logo_url !== undefined) {
    updates.brand_logo_url = body.brand_logo_url?.trim() || null;
  }
  if (body.support_email !== undefined) {
    updates.support_email = body.support_email?.trim() || null;
  }
  if (typeof body.auto_reports_enabled === "boolean") {
    updates.auto_reports_enabled = body.auto_reports_enabled;
  }
  if (body.auto_reports_day != null) {
    updates.auto_reports_day = body.auto_reports_day;
  }
  if (typeof body.slack_alerts_enabled === "boolean") {
    updates.slack_alerts_enabled = body.slack_alerts_enabled;
  }
  if (body.slack_webhook_url !== undefined) {
    const url = body.slack_webhook_url?.trim() || null;
    if (url && !url.startsWith("https://hooks.slack.com/")) {
      return NextResponse.json(
        { error: "slack_webhook_url must be a valid Slack incoming webhook URL" },
        { status: 400 }
      );
    }
    updates.slack_webhook_url = url;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("organizations")
    .update(updates)
    .eq("id", profile.organization_id)
    .select(
      "id, name, slug, timezone, site_limit, plan_name, status_page_enabled, alert_email_enabled, auto_reports_enabled, auto_reports_day, slack_alerts_enabled, slack_webhook_url, white_label_enabled, brand_name, brand_logo_url, support_email"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, settings: data });
}
