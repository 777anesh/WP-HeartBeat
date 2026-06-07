import { NextResponse } from "next/server";

import {
  unauthorizedCronResponse,
  verifyCronSecret,
} from "@/lib/auth/cron";
import { runDailyPageSpeedChecks } from "@/lib/monitoring/run-pagespeed";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!verifyCronSecret(request)) {
    return unauthorizedCronResponse();
  }

  try {
    const result = await runDailyPageSpeedChecks();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "PageSpeed cron failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
