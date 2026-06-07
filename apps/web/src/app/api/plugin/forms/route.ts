import { NextResponse } from "next/server";

import { verifyPluginRequest } from "@/lib/auth/plugin";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type IncomingForm = {
  external_id: string;
  name: string;
  plugin_type?: string;
  page_url: string;
};

const VALID_PLUGIN_TYPES = new Set(["cf7", "wpforms", "other"]);

export async function POST(request: Request) {
  const siteId = request.headers.get("x-site-id") ?? "";
  const pluginSecret = request.headers.get("x-plugin-secret") ?? "";

  const site = await verifyPluginRequest(siteId, pluginSecret);
  if (!site) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  let body: { forms?: IncomingForm[] } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const forms = Array.isArray(body.forms) ? body.forms : [];
  const admin = createAdminClient();
  const now = new Date().toISOString();
  const seenKeys = new Set<string>();

  for (const form of forms) {
    if (!form.external_id || !form.name || !form.page_url) {
      continue;
    }

    const pluginType = VALID_PLUGIN_TYPES.has(form.plugin_type ?? "")
      ? (form.plugin_type as string)
      : "cf7";
    const key = `${pluginType}:${form.external_id}`;
    seenKeys.add(key);

    await admin.from("monitored_forms").upsert(
      {
        site_id: site.id,
        external_id: String(form.external_id),
        name: form.name,
        plugin_type: pluginType,
        page_url: form.page_url,
        enabled: true,
        updated_at: now,
      },
      { onConflict: "site_id,external_id,plugin_type" }
    );
  }

  const { data: existing } = await admin
    .from("monitored_forms")
    .select("id, external_id, plugin_type")
    .eq("site_id", site.id)
    .eq("enabled", true);

  for (const row of existing ?? []) {
    const key = `${row.plugin_type}:${row.external_id}`;
    if (!seenKeys.has(key)) {
      await admin
        .from("monitored_forms")
        .update({ enabled: false, updated_at: now })
        .eq("id", row.id);
    }
  }

  return NextResponse.json({
    ok: true,
    synced: seenKeys.size,
    received_at: now,
  });
}
