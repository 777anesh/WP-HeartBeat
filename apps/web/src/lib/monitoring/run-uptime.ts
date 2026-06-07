import { notifyOrgAdmins } from "@/lib/alerts/notify";
import {
  closeUptimeIncident,
  openUptimeIncident,
} from "@/lib/monitoring/incidents";
import { checkSiteUptime } from "@/lib/monitoring/uptime";
import { createAdminClient } from "@/lib/supabase/admin";

type SiteRow = {
  id: string;
  name: string;
  url: string;
  organization_id: string;
  uptime_status: string;
};

export async function runUptimeChecks() {
  const admin = createAdminClient();

  const { data: sites, error } = await admin
    .from("sites")
    .select("id, name, url, organization_id, uptime_status")
    .eq("status", "active");

  if (error) {
    throw new Error(error.message);
  }

  const results: Array<{ siteId: string; up: boolean }> = [];

  for (const site of (sites ?? []) as SiteRow[]) {
    const check = await checkSiteUptime(site.url);
    const newStatus = check.up ? "up" : "down";
    const previousStatus = site.uptime_status;

    await admin.from("site_checks").insert({
      site_id: site.id,
      check_type: "uptime",
      result: check.up ? "up" : "down",
      response_time_ms: check.responseTimeMs,
      status_code: check.statusCode,
      details: { error: check.error },
    });

    await admin
      .from("sites")
      .update({
        uptime_status: newStatus,
        last_uptime_at: new Date().toISOString(),
        last_check_at: new Date().toISOString(),
      })
      .eq("id", site.id);

    const now = new Date().toISOString();

    if (previousStatus !== "down" && newStatus === "down") {
      await openUptimeIncident({
        siteId: site.id,
        organizationId: site.organization_id,
        startedAt: now,
      });

      await notifyOrgAdmins({
        organizationId: site.organization_id,
        siteId: site.id,
        siteName: site.name,
        siteUrl: site.url,
        type: "uptime_down",
        title: "Site is down",
        body: check.error ?? `Site returned HTTP ${check.statusCode ?? "error"}.`,
      });
    }

    if (previousStatus === "down" && newStatus === "up") {
      await closeUptimeIncident({ siteId: site.id, endedAt: now });

      await notifyOrgAdmins({
        organizationId: site.organization_id,
        siteId: site.id,
        siteName: site.name,
        siteUrl: site.url,
        type: "uptime_recovered",
        title: "Site recovered",
        body: `Site is responding again (${check.responseTimeMs}ms).`,
      });
    }

    results.push({ siteId: site.id, up: check.up });
  }

  return { checked: results.length, results };
}
