import type { PageSpeedReport } from "@/lib/pagespeed/types";
import type { SeoAuditResult } from "@/lib/seo/types";
import { buildReportSummary } from "@/lib/reports/summary";
import type { ReportSummary } from "@/lib/reports/types";

type PriorReport = {
  summary: ReportSummary | null;
  seo_data: SeoAuditResult | null;
};

type IncidentSummary = {
  count: number;
  totalMinutes: number;
};

function deltaLabel(current: number | null, previous: number | null): string | null {
  if (current == null || previous == null) return null;
  const diff = current - previous;
  if (diff === 0) return null;
  const dir = diff > 0 ? "improved" : "dropped";
  return `${dir} by ${Math.abs(diff)} point${Math.abs(diff) === 1 ? "" : "s"}`;
}

function rankOpportunities(pagespeed: PageSpeedReport): string[] {
  const items = [
    ...pagespeed.mobile.opportunities.map((o) => ({
      title: o.title,
      strategy: "Mobile",
      savings: o.displayValue,
    })),
    ...pagespeed.desktop.opportunities.map((o) => ({
      title: o.title,
      strategy: "Desktop",
      savings: o.displayValue,
    })),
  ];

  const seen = new Set<string>();
  const ranked: string[] = [];

  for (const item of items) {
    const key = item.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const savings = item.savings ? ` (${item.savings})` : "";
    ranked.push(`${item.strategy}: ${item.title}${savings}`);
    if (ranked.length >= 3) break;
  }

  return ranked;
}

function compareSeoChecks(
  current: SeoAuditResult,
  previous: SeoAuditResult | null
): { newFailures: string[]; fixed: string[] } {
  if (!previous) return { newFailures: [], fixed: [] };

  const prevFails = new Set(
    previous.checks.filter((c) => c.status === "fail").map((c) => c.id)
  );
  const currFails = new Set(
    current.checks.filter((c) => c.status === "fail").map((c) => c.id)
  );

  const newFailures = current.checks
    .filter((c) => c.status === "fail" && !prevFails.has(c.id))
    .map((c) => c.label);

  const fixed = previous.checks
    .filter((c) => c.status === "fail" && !currFails.has(c.id))
    .map((c) => c.label);

  return { newFailures, fixed };
}

function slowCoreWebVitals(pagespeed: PageSpeedReport): string[] {
  const slow: string[] = [];
  for (const result of [pagespeed.mobile, pagespeed.desktop]) {
    for (const metric of result.coreWebVitals) {
      if (metric.category === "SLOW") {
        slow.push(`${result.strategy}: ${metric.title} (${metric.displayValue ?? "slow"})`);
      }
    }
  }
  return slow.slice(0, 2);
}

export function buildReportNarrative(
  pagespeed: PageSpeedReport,
  seo: SeoAuditResult,
  prior?: PriorReport | null,
  incidents?: IncidentSummary | null
): ReportSummary {
  const base = buildReportSummary(pagespeed, seo);
  const priorSummary = prior?.summary ?? null;
  const priorSeo = prior?.seo_data ?? null;

  const whatChanged: string[] = [];
  const priorities: string[] = [];

  const perfDelta = deltaLabel(
    base.performanceScore,
    priorSummary?.performanceScore ?? null
  );
  if (perfDelta) {
    whatChanged.push(
      `Average performance ${perfDelta} (${priorSummary?.performanceScore ?? "—"} → ${base.performanceScore ?? "—"}/100).`
    );
  }

  const seoDelta = deltaLabel(base.seoScore, priorSummary?.seoScore ?? null);
  if (seoDelta) {
    whatChanged.push(
      `SEO audit score ${seoDelta} (${priorSummary?.seoScore ?? "—"} → ${base.seoScore}/100).`
    );
  }

  if (
    base.mobilePerformance != null &&
    base.desktopPerformance != null &&
    base.mobilePerformance < base.desktopPerformance - 15
  ) {
    whatChanged.push(
      `Mobile performance (${base.mobilePerformance}/100) trails desktop (${base.desktopPerformance}/100) — prioritize mobile fixes.`
    );
  }

  const { newFailures, fixed } = compareSeoChecks(seo, priorSeo);
  newFailures.forEach((label) =>
    whatChanged.push(`New SEO issue: ${label}.`)
  );
  fixed.forEach((label) =>
    whatChanged.push(`Resolved SEO issue: ${label}.`)
  );

  if (incidents && incidents.count > 0) {
    whatChanged.push(
      `${incidents.count} downtime incident${incidents.count === 1 ? "" : "s"} this period (≈${incidents.totalMinutes} min total).`
    );
  }

  if (whatChanged.length === 0) {
    whatChanged.push("Scores and checks are stable compared to the previous reporting period.");
  }

  const opportunities = rankOpportunities(pagespeed);
  priorities.push(...opportunities);

  const slowVitals = slowCoreWebVitals(pagespeed);
  slowVitals.forEach((item) => priorities.push(`Address slow Core Web Vital — ${item}`));

  base.recommendations.slice(0, 2).forEach((rec) => {
    if (!priorities.some((p) => p.toLowerCase().includes(rec.slice(0, 20).toLowerCase()))) {
      priorities.push(rec);
    }
  });

  const uniquePriorities = Array.from(new Set(priorities)).slice(0, 3);

  let executiveSummary: string;

  if (base.performanceScore != null && base.performanceScore >= 90 && base.seoScore >= 80) {
    executiveSummary = `${pagespeed.url} is in strong shape this period with solid performance (${base.performanceScore}/100) and SEO (${base.seoScore}/100). `;
    if (perfDelta?.includes("dropped")) {
      executiveSummary += `There was a modest decline versus last month — review the priorities below. `;
    } else {
      executiveSummary += `Maintain current optimization and continue monitoring for regressions. `;
    }
  } else if (base.performanceScore != null && base.performanceScore < 70) {
    executiveSummary = `Performance needs attention this period (average ${base.performanceScore}/100). `;
    executiveSummary += `Page speed is likely affecting user experience and search visibility. `;
    executiveSummary += `Focus on the ranked priorities below, especially mobile optimizations.`;
  } else {
    executiveSummary = `This month's snapshot shows performance at ${base.performanceScore ?? "—"}/100 and SEO at ${base.seoScore}/100. `;
    if (perfDelta) {
      executiveSummary += `Performance ${perfDelta} month-over-month. `;
    }
    executiveSummary += `The changes and action items below highlight what to address before the next reporting cycle.`;
  }

  if (incidents && incidents.count > 0) {
    executiveSummary += ` Uptime was impacted by ${incidents.count} incident${incidents.count === 1 ? "" : "s"} during this period.`;
  }

  return {
    ...base,
    executiveSummary,
    whatChanged: whatChanged.slice(0, 6),
    priorities: uniquePriorities,
  };
}
