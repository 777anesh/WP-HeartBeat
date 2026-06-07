import { createAdminClient } from "@/lib/supabase/admin";

export async function openUptimeIncident(input: {
  siteId: string;
  organizationId: string;
  startedAt: string;
}) {
  const admin = createAdminClient();
  await admin.from("uptime_incidents").insert({
    site_id: input.siteId,
    organization_id: input.organizationId,
    started_at: input.startedAt,
  });
}

export async function closeUptimeIncident(input: {
  siteId: string;
  endedAt: string;
}) {
  const admin = createAdminClient();

  const { data: open } = await admin
    .from("uptime_incidents")
    .select("id, started_at")
    .eq("site_id", input.siteId)
    .is("ended_at", null)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!open) return;

  const started = new Date(open.started_at).getTime();
  const ended = new Date(input.endedAt).getTime();
  const durationSeconds = Math.max(0, Math.round((ended - started) / 1000));

  await admin
    .from("uptime_incidents")
    .update({
      ended_at: input.endedAt,
      duration_seconds: durationSeconds,
    })
    .eq("id", open.id);
}

export async function getIncidentSummaryForPeriod(
  siteId: string,
  start: string,
  end: string
): Promise<{ count: number; totalMinutes: number }> {
  const admin = createAdminClient();

  const { data } = await admin
    .from("uptime_incidents")
    .select("duration_seconds, started_at, ended_at")
    .eq("site_id", siteId)
    .gte("started_at", start)
    .lte("started_at", end);

  let totalSeconds = 0;
  for (const row of data ?? []) {
    if (row.duration_seconds != null) {
      totalSeconds += row.duration_seconds;
    } else if (row.ended_at) {
      totalSeconds += Math.max(
        0,
        Math.round(
          (new Date(row.ended_at).getTime() -
            new Date(row.started_at).getTime()) /
            1000
        )
      );
    }
  }

  return {
    count: data?.length ?? 0,
    totalMinutes: Math.round(totalSeconds / 60),
  };
}
