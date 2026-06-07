import { NextResponse } from "next/server";

import {
  unauthorizedCronResponse,
  verifyCronSecret,
} from "@/lib/auth/cron";
import { runAutoMonthlyReports } from "@/lib/reports/run-auto";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!verifyCronSecret(request)) {
    return unauthorizedCronResponse();
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";

  try {
    const result = await runAutoMonthlyReports({ force });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Monthly reports cron failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
