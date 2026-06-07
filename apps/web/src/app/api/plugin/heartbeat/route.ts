import { NextResponse } from "next/server";

import { verifyPluginRequest } from "@/lib/auth/plugin";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const siteId = request.headers.get("x-site-id") ?? "";
  const pluginSecret = request.headers.get("x-plugin-secret") ?? "";

  const site = await verifyPluginRequest(siteId, pluginSecret);
  if (!site) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  let body: {
    wp_version?: string;
    php_version?: string;
    plugin_version?: string;
  } = {};

  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();

  await admin.from("site_checks").insert({
    site_id: site.id,
    check_type: "heartbeat",
    result: "ok",
    details: {
      wp_version: body.wp_version ?? null,
      php_version: body.php_version ?? null,
      plugin_version: body.plugin_version ?? null,
    },
  });

  await admin
    .from("sites")
    .update({
      plugin_last_seen_at: now,
      plugin_version: body.plugin_version ?? null,
      last_check_at: now,
      status: site.status === "pending" ? "active" : site.status,
    })
    .eq("id", site.id);

  return NextResponse.json({
    ok: true,
    site: site.name,
    received_at: now,
  });
}
