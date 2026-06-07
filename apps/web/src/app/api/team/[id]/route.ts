import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (params.id === profile.id) {
    return NextResponse.json({ error: "Cannot change your own role here" }, { status: 400 });
  }

  let body: { role?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.role || !["admin", "member"].includes(body.role)) {
    return NextResponse.json({ error: "role must be admin or member" }, { status: 400 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ role: body.role })
    .eq("id", params.id)
    .eq("organization_id", profile.organization_id)
    .select("id, email, full_name, role")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, member: data });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (params.id === profile.id) {
    return NextResponse.json({ error: "Cannot remove yourself" }, { status: 400 });
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ organization_id: null, role: "member" })
    .eq("id", params.id)
    .eq("organization_id", profile.organization_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
