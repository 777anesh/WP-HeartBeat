import { randomBytes } from "crypto";
import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type RouteContext = { params: { id: string } };

function generatePluginSecret() {
  return randomBytes(32).toString("hex");
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    name?: string;
    url?: string;
    status?: string;
    client_id?: string | null;
    rotate_secret?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, string | null> = {};
  if (body.name?.trim()) updates.name = body.name.trim();
  if (body.url?.trim()) updates.url = body.url.trim();
  if (body.status && ["active", "paused", "pending"].includes(body.status)) {
    updates.status = body.status;
  }
  if (body.client_id !== undefined) {
    updates.client_id = body.client_id;
  }
  if (body.rotate_secret) {
    updates.plugin_secret = generatePluginSecret();
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("sites")
    .update(updates)
    .eq("id", params.id)
    .eq("organization_id", profile.organization_id)
    .select("id, name, url, status, client_id, plugin_secret")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, site: data });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("sites")
    .delete()
    .eq("id", params.id)
    .eq("organization_id", profile.organization_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
