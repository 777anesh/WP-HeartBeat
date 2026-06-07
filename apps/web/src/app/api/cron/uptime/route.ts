import { NextResponse } from "next/server";

import {
  unauthorizedCronResponse,
  verifyCronSecret,
} from "@/lib/auth/cron";
import { runUptimeChecks } from "@/lib/monitoring/run-uptime";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!verifyCronSecret(request)) {
    return unauthorizedCronResponse();
  }

  try {
    const result = await runUptimeChecks();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Uptime cron failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
