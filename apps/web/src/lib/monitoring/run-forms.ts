import { notifyOrgAdmins } from "@/lib/alerts/notify";
import { checkFormPage } from "@/lib/monitoring/form-check";
import { createAdminClient } from "@/lib/supabase/admin";

type MonitoredFormRow = {
  id: string;
  site_id: string;
  external_id: string;
  name: string;
  plugin_type: string;
  page_url: string;
  status: string;
  sites: {
    name: string;
    url: string;
    organization_id: string;
  };
};

export async function runFormChecks() {
  const admin = createAdminClient();

  const { data: forms, error } = await admin
    .from("monitored_forms")
    .select(
      "id, site_id, external_id, name, plugin_type, page_url, status, sites!inner(name, url, organization_id)"
    )
    .eq("enabled", true);

  if (error) {
    throw new Error(error.message);
  }

  const results: Array<{ formId: string; ok: boolean }> = [];

  for (const raw of forms ?? []) {
    const site = Array.isArray(raw.sites) ? raw.sites[0] : raw.sites;
    if (!site) {
      continue;
    }

    const row: MonitoredFormRow = {
      id: raw.id,
      site_id: raw.site_id,
      external_id: raw.external_id,
      name: raw.name,
      plugin_type: raw.plugin_type,
      page_url: raw.page_url,
      status: raw.status,
      sites: site,
    };
    const check = await checkFormPage(
      row.page_url,
      row.plugin_type,
      row.external_id
    );
    const newStatus = check.ok ? "ok" : "down";
    const previousStatus = row.status;
    const now = new Date().toISOString();

    await admin.from("site_checks").insert({
      site_id: row.site_id,
      check_type: "form",
      result: check.ok ? "ok" : "down",
      status_code: check.statusCode,
      details: {
        form_id: row.id,
        form_name: row.name,
        page_url: row.page_url,
        error: check.error,
      },
    });

    await admin
      .from("monitored_forms")
      .update({
        status: newStatus,
        last_checked_at: now,
        last_error: check.error,
        updated_at: now,
      })
      .eq("id", row.id);

    if (previousStatus !== "down" && newStatus === "down") {
      await notifyOrgAdmins({
        organizationId: row.sites.organization_id,
        siteId: row.site_id,
        siteName: row.sites.name,
        siteUrl: row.sites.url,
        type: "form_down",
        title: `Form down — ${row.name}`,
        body: check.error ?? `Form page check failed for ${row.page_url}`,
      });
    }

    if (previousStatus === "down" && newStatus === "ok") {
      await notifyOrgAdmins({
        organizationId: row.sites.organization_id,
        siteId: row.site_id,
        siteName: row.sites.name,
        siteUrl: row.sites.url,
        type: "form_recovered",
        title: `Form recovered — ${row.name}`,
        body: `Form is responding again at ${row.page_url}`,
      });
    }

    results.push({ formId: row.id, ok: check.ok });
  }

  return { checked: results.length, results };
}
