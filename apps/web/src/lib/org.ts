import { createClient } from "@/lib/supabase/server";

export type OrgSettings = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  status_page_enabled: boolean;
  site_limit: number;
  plan_name: string;
  alert_email_enabled: boolean;
  slack_alerts_enabled: boolean;
  white_label_enabled: boolean;
  brand_name: string | null;
  brand_logo_url: string | null;
  support_email: string | null;
  auto_reports_enabled: boolean;
  auto_reports_day: number;
};

export async function getOrganization(
  organizationId: string
): Promise<OrgSettings | null> {
  const supabase = createClient();
  const { data } = await supabase
    .from("organizations")
    .select(
      "id, name, slug, timezone, site_limit, plan_name, status_page_enabled, alert_email_enabled, slack_alerts_enabled, white_label_enabled, brand_name, brand_logo_url, support_email, auto_reports_enabled, auto_reports_day"
    )
    .eq("id", organizationId)
    .single();

  return data as OrgSettings | null;
}

export function displayBrandName(org: OrgSettings | null) {
  if (org?.white_label_enabled && org.brand_name?.trim()) {
    return org.brand_name.trim();
  }
  return "WP Client Monitor";
}
