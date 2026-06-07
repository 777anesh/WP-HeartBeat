import { notifyOrgAdmins } from "@/lib/alerts/notify";
import { fetchPageSpeedReport } from "@/lib/pagespeed/client";
import { createAdminClient } from "@/lib/supabase/admin";

const PERFORMANCE_THRESHOLD = 50;
const PERFORMANCE_DROP_THRESHOLD = 15;

type SiteRow = {
  id: string;
  name: string;
  url: string;
  organization_id: string;
  last_performance_score: number | null;
  last_pagespeed_at: string | null;
};

function hoursSince(iso: string | null): number {
  if (!iso) return Infinity;
  return (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60);
}

export async function runDailyPageSpeedChecks() {
  const admin = createAdminClient();

  const { data: sites, error } = await admin
    .from("sites")
    .select(
      "id, name, url, organization_id, last_performance_score, last_pagespeed_at"
    )
    .eq("status", "active");

  if (error) {
    throw new Error(error.message);
  }

  const dueSites = ((sites ?? []) as SiteRow[]).filter(
    (site) => hoursSince(site.last_pagespeed_at) >= 24
  );

  const results: Array<{ siteId: string; score: number | null }> = [];

  for (const site of dueSites) {
    try {
      const report = await fetchPageSpeedReport(site.url);
      const mobileScore = report.mobile.scores.performance;
      const desktopScore = report.desktop.scores.performance;
      const scores = [mobileScore, desktopScore].filter(
        (score): score is number => score != null
      );
      const avgScore =
        scores.length > 0
          ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
          : null;

      const degraded =
        avgScore != null &&
        (avgScore < PERFORMANCE_THRESHOLD ||
          (site.last_performance_score != null &&
            site.last_performance_score - avgScore >= PERFORMANCE_DROP_THRESHOLD));

      await admin.from("site_checks").insert({
        site_id: site.id,
        check_type: "pagespeed",
        result: degraded ? "degraded" : "ok",
        details: {
          mobile: report.mobile.scores,
          desktop: report.desktop.scores,
          average: avgScore,
        },
      });

      await admin
        .from("sites")
        .update({
          last_pagespeed_at: new Date().toISOString(),
          last_performance_score: avgScore,
          last_check_at: new Date().toISOString(),
        })
        .eq("id", site.id);

      if (degraded && avgScore != null) {
        await notifyOrgAdmins({
          organizationId: site.organization_id,
          siteId: site.id,
          siteName: site.name,
          siteUrl: site.url,
          type: "performance_degraded",
          title: "Performance degraded",
          body: `Average PageSpeed score is ${avgScore}/100 (was ${site.last_performance_score ?? "unknown"}).`,
        });
      }

      results.push({ siteId: site.id, score: avgScore });
    } catch {
      results.push({
        siteId: site.id,
        score: null,
      });
    }
  }

  return { checked: results.length, skipped: (sites?.length ?? 0) - dueSites.length, results };
}
