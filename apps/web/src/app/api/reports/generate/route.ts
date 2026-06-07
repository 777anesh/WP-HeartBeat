import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { generateMonthlyReport } from "@/lib/reports/generate";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { siteId?: string; reportPeriod?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.siteId) {
    return NextResponse.json({ error: "siteId is required" }, { status: 400 });
  }

  try {
    const result = await generateMonthlyReport({
      siteId: body.siteId,
      userId: profile.id,
      reportPeriod: body.reportPeriod,
    });

    return NextResponse.json({
      ok: true,
      reportId: result.reportId,
      pdfPath: result.storagePath,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Report generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
