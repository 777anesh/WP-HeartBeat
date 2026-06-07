import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: { id: string };
};

export async function GET(_request: Request, context: RouteContext) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("monthly_reports")
    .select("id, site_id, pdf_storage_path, status")
    .eq("id", context.params.id)
    .single();

  const report = data as {
    id: string;
    site_id: string;
    pdf_storage_path: string | null;
    status: string;
  } | null;

  if (error || !report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  if (report.status !== "completed" || !report.pdf_storage_path) {
    return NextResponse.json({ error: "PDF not available" }, { status: 404 });
  }

  const { data: siteData } = await supabase
    .from("sites")
    .select("name")
    .eq("id", report.site_id)
    .single();
  const site = siteData as { name: string } | null;

  const { data: file, error: downloadError } = await supabase.storage
    .from("reports")
    .download(report.pdf_storage_path);

  if (downloadError || !file) {
    return NextResponse.json(
      { error: "Failed to download PDF" },
      { status: 500 }
    );
  }

  const filename = `${site?.name ?? "site"}-monthly-report.pdf`.replace(
    /\s+/g,
    "-"
  );

  return new NextResponse(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
