import { getDisplayStatus } from "@/lib/dashboard/site-status";
import type { DashboardData, DashboardSite } from "@/lib/dashboard/types";
import { createClient } from "@/lib/supabase/server";

type SiteRow = {
  id: string;
  name: string;
  url: string;
  status: string;
  client_id: string | null;
  uptime_status: string;
  last_performance_score: number | null;
  plugin_last_seen_at: string | null;
  last_check_at: string | null;
};

type CheckRow = {
  site_id: string;
  result: string;
  response_time_ms: number | null;
  created_at: string;
  check_type: string;
};

function buildSparkline(values: number[], points = 7): number[] {
  if (values.length === 0) {
    return Array(points).fill(50);
  }
  const slice = values.slice(-points);
  while (slice.length < points) {
    slice.unshift(slice[0] ?? 50);
  }
  return slice;
}

function calcUptimePercent(checks: CheckRow[]): number | null {
  if (checks.length === 0) return null;
  const up = checks.filter((check) => check.result === "up" || check.result === "ok").length;
  return Math.round((up / checks.length) * 10000) / 100;
}

export async function getDashboardData(
  organizationId: string,
  profileId: string
): Promise<DashboardData> {
  const supabase = createClient();

  const [{ data: org }, { data: siteRows }, { count: unreadAlerts }, { count: reportsMonth }] =
    await Promise.all([
      supabase.from("organizations").select("name").eq("id", organizationId).single(),
      supabase
        .from("sites")
        .select(
          "id, name, url, status, client_id, uptime_status, last_performance_score, plugin_last_seen_at, last_check_at"
        )
        .eq("organization_id", organizationId)
        .order("name"),
      supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("profile_id", profileId)
        .is("read_at", null),
      supabase
        .from("monthly_reports")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("status", "completed")
        .gte(
          "created_at",
          new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
        ),
    ]);

  const sites = (siteRows ?? []) as SiteRow[];
  const siteIds = sites.map((site) => site.id);

  const checksBySite: Record<string, CheckRow[]> = {};
  const alertsBySite: Record<string, number> = {};

  if (siteIds.length > 0) {
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [{ data: checks }, { data: alerts }] = await Promise.all([
      supabase
        .from("site_checks")
        .select("site_id, result, response_time_ms, created_at, check_type")
        .in("site_id", siteIds)
        .gte("created_at", since7d)
        .order("created_at", { ascending: true }),
      supabase
        .from("notifications")
        .select("site_id")
        .eq("profile_id", profileId)
        .is("read_at", null)
        .in("site_id", siteIds),
    ]);

    for (const check of (checks ?? []) as CheckRow[]) {
      if (!checksBySite[check.site_id]) checksBySite[check.site_id] = [];
      checksBySite[check.site_id].push(check);
    }

    for (const alert of alerts ?? []) {
      const siteId = (alert as { site_id: string | null }).site_id;
      if (siteId) alertsBySite[siteId] = (alertsBySite[siteId] ?? 0) + 1;
    }
  }

  const dashboardSites: DashboardSite[] = sites.map((site) => {
    const siteChecks = checksBySite[site.id] ?? [];
    const uptimeChecks = siteChecks.filter((check) => check.check_type === "uptime");

    const uptimeTrend = buildSparkline(
      uptimeChecks.map((check) => (check.result === "up" ? 100 : check.result === "down" ? 0 : 50))
    );

    const latestUptime = uptimeChecks.at(-1);

    return {
      id: site.id,
      name: site.name,
      url: site.url,
      rawStatus: site.status,
      clientId: site.client_id,
      displayStatus: getDisplayStatus(site),
      uptimePercent7d: calcUptimePercent(uptimeChecks),
      uptimeTrend,
      responseTimeMs: latestUptime?.response_time_ms ?? null,
      performanceScore: site.last_performance_score,
      lastCheckAt: site.last_check_at,
      alertCount: alertsBySite[site.id] ?? 0,
    };
  });

  const statusCounts = dashboardSites.reduce(
    (acc, site) => {
      acc[site.displayStatus] += 1;
      return acc;
    },
    { up: 0, down: 0, degraded: 0, disconnected: 0 }
  );

  const performanceScores = dashboardSites
    .map((site) => site.performanceScore)
    .filter((score): score is number => score != null);

  const avgPerformance =
    performanceScores.length > 0
      ? Math.round(
          performanceScores.reduce((sum, score) => sum + score, 0) / performanceScores.length
        )
      : null;

  const allUptimeChecks = Object.values(checksBySite)
    .flat()
    .filter((check) => check.check_type === "uptime");

  const overallUptime = calcUptimePercent(allUptimeChecks);

  return {
    organizationName: (org as { name: string } | null)?.name ?? "Organization",
    unreadAlerts: unreadAlerts ?? 0,
    stats: {
      overallUptime,
      uptimeTrend: buildSparkline(
        allUptimeChecks.map((check) => (check.result === "up" ? 100 : 0))
      ),
      sitesUp: statusCounts.up,
      sitesDown: statusCounts.down,
      sitesDegraded: statusCounts.degraded,
      sitesDisconnected: statusCounts.disconnected,
      totalSites: sites.length,
      avgPerformance,
      reportsThisMonth: reportsMonth ?? 0,
    },
    sites: dashboardSites,
  };
}
