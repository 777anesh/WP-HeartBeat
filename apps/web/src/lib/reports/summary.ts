import type { PageSpeedReport } from "@/lib/pagespeed/types";
import type { SeoAuditResult } from "@/lib/seo/types";
import type { ReportSummary } from "@/lib/reports/types";

export function buildReportSummary(
  pagespeed: PageSpeedReport,
  seo: SeoAuditResult
): ReportSummary {
  const mobilePerformance = pagespeed.mobile.scores.performance;
  const desktopPerformance = pagespeed.desktop.scores.performance;
  const performanceScores = [mobilePerformance, desktopPerformance].filter(
    (score): score is number => score != null
  );
  const performanceScore =
    performanceScores.length > 0
      ? Math.round(
          performanceScores.reduce((sum, score) => sum + score, 0) /
            performanceScores.length
        )
      : null;

  const highlights: string[] = [];
  const recommendations: string[] = [];

  if (performanceScore != null && performanceScore >= 90) {
    highlights.push(`Strong performance average (${performanceScore}/100).`);
  } else if (performanceScore != null) {
    recommendations.push(
      `Performance average is ${performanceScore}/100 — review PageSpeed opportunities.`
    );
  }

  if (seo.score >= 80) {
    highlights.push(`SEO audit score is ${seo.score}/100.`);
  } else {
    recommendations.push(`SEO audit score is ${seo.score}/100 — address failed checks.`);
  }

  const failedSeo = seo.checks.filter((check) => check.status === "fail");
  failedSeo.slice(0, 3).forEach((check) => {
    recommendations.push(`${check.label}: ${check.detail}`);
  });

  pagespeed.mobile.opportunities.slice(0, 2).forEach((item) => {
    recommendations.push(`Mobile — ${item.title}`);
  });

  if (highlights.length === 0) {
    highlights.push("Monthly snapshot captured for client reporting.");
  }

  return {
    performanceScore,
    seoScore: seo.score,
    mobilePerformance,
    desktopPerformance,
    highlights: highlights.slice(0, 4),
    recommendations: recommendations.slice(0, 6),
  };
}
