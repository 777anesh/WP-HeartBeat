import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const profile = await getProfile();

  if (!profile?.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim().toLowerCase();

  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const supabase = createClient();
  const orgId = profile.organization_id;

  const [{ data: sites }, { data: clients }, { data: forms }] = await Promise.all([
    supabase
      .from("sites")
      .select("id, name, url")
      .eq("organization_id", orgId)
      .or(`name.ilike.%${query}%,url.ilike.%${query}%`)
      .limit(5),
    supabase
      .from("clients")
      .select("id, name, company")
      .eq("organization_id", orgId)
      .or(`name.ilike.%${query}%,company.ilike.%${query}%`)
      .limit(5),
    supabase
      .from("monitored_forms")
      .select("id, name, page_url, sites!inner(organization_id)")
      .eq("sites.organization_id", orgId)
      .ilike("name", `%${query}%`)
      .limit(5),
  ]);

  const results = [
    ...(sites ?? []).map((site) => ({
      type: "site" as const,
      id: site.id,
      title: site.name,
      subtitle: site.url,
      href: "/admin/sites",
    })),
    ...(clients ?? []).map((client) => ({
      type: "client" as const,
      id: client.id,
      title: client.name,
      subtitle: client.company ?? "Client",
      href: "/admin/clients",
    })),
    ...(forms ?? []).map((form) => ({
      type: "form" as const,
      id: form.id,
      title: form.name,
      subtitle: form.page_url,
      href: "/admin/forms",
    })),
  ];

  return NextResponse.json({ results });
}
