import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { email?: string; role?: string; full_name?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "email is required" }, { status: 400 });
  }

  const role = body.role === "admin" ? "admin" : "member";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const admin = createAdminClient();

  const { data: existingUsers } = await admin.auth.admin.listUsers();
  const existing = existingUsers?.users.find(
    (user) => user.email?.toLowerCase() === email
  );

  if (existing) {
    const { error: linkError } = await admin
      .from("profiles")
      .update({
        organization_id: profile.organization_id,
        role,
        full_name: body.full_name?.trim() || existing.user_metadata?.full_name || null,
        email,
      })
      .eq("id", existing.id);

    if (linkError) {
      return NextResponse.json({ error: linkError.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      message: "Existing user added to your organization",
    });
  }

  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: {
      organization_id: profile.organization_id,
      role,
      full_name: body.full_name?.trim() || "",
    },
    redirectTo: `${appUrl}/auth/callback`,
  });

  if (inviteError) {
    return NextResponse.json({ error: inviteError.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    message: "Invitation sent. They will join your organization on signup.",
  });
}
