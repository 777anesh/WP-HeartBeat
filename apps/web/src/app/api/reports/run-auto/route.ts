import { NextResponse } from "next/server";

import { getProfile } from "@/lib/auth";
import { runAutoMonthlyReports } from "@/lib/reports/run-auto";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { force?: boolean; reportPeriod?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  try {
    const result = await runAutoMonthlyReports({
      force: body.force ?? true,
      reportPeriod: body.reportPeriod,
      organizationId: profile.organization_id,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Auto report run failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
