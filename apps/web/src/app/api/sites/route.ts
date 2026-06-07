import { randomBytes } from "crypto";
import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function generatePluginSecret() {
  return randomBytes(32).toString("hex");
}

export async function POST(request: Request) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { name?: string; url?: string; client_id?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.name?.trim() || !body.url?.trim()) {
    return NextResponse.json(
      { error: "name and url are required" },
      { status: 400 }
    );
  }

  const supabase = createClient();

  const [{ count: siteCount }, { data: org }] = await Promise.all([
    supabase
      .from("sites")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", profile.organization_id),
    supabase
      .from("organizations")
      .select("site_limit")
      .eq("id", profile.organization_id)
      .single(),
  ]);

  const limit = org?.site_limit ?? 30;
  if ((siteCount ?? 0) >= limit) {
    return NextResponse.json(
      { error: `Site limit reached (${limit}). Upgrade plan or remove a site.` },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from("sites")
    .insert({
      name: body.name.trim(),
      url: body.url.trim(),
      organization_id: profile.organization_id,
      status: "pending",
      plugin_secret: generatePluginSecret(),
      client_id: body.client_id || null,
    })
    .select("id, name, url, plugin_secret")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, site: data });
}
