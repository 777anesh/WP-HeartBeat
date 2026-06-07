import { notifyMonthlyReportReady } from "@/lib/alerts/notify";
import { generateMonthlyReport } from "@/lib/reports/generate";
import {
  formatReportPeriod,
  isWithinAutoReportWindow,
  previousMonthPeriod,
} from "@/lib/reports/period";
import { createAdminClient } from "@/lib/supabase/admin";

type OrgRow = {
  id: string;
  name: string;
  auto_reports_enabled: boolean;
  auto_reports_day: number;
};

type SiteRow = {
  id: string;
  name: string;
  organization_id: string;
  status: string;
};

export type AutoReportResult = {
  siteId: string;
  siteName: string;
  status: "generated" | "skipped" | "failed";
  reportId?: string;
  error?: string;
};

export async function runAutoMonthlyReports(options?: {
  force?: boolean;
  reportPeriod?: string;
  organizationId?: string;
}) {
  const admin = createAdminClient();
  const reportPeriod = options?.reportPeriod ?? previousMonthPeriod();

  let orgQuery = admin
    .from("organizations")
    .select("id, name, auto_reports_enabled, auto_reports_day");

  if (options?.organizationId) {
    orgQuery = orgQuery.eq("id", options.organizationId);
  }

  const { data: orgs, error: orgError } = await orgQuery;

  if (orgError) {
    throw new Error(orgError.message);
  }

  const results: AutoReportResult[] = [];
  const orgSummaries: Record<
    string,
    { name: string; generated: number; failed: number; periodLabel: string }
  > = {};

  for (const org of (orgs ?? []) as OrgRow[]) {
    if (!org.auto_reports_enabled && !options?.force) {
      continue;
    }

    if (!options?.force && !isWithinAutoReportWindow(org.auto_reports_day)) {
      continue;
    }

    const { data: sites } = await admin
      .from("sites")
      .select("id, name, organization_id, status")
      .eq("organization_id", org.id)
      .in("status", ["active", "pending"]);

    orgSummaries[org.id] = {
      name: org.name,
      generated: 0,
      failed: 0,
      periodLabel: formatReportPeriod(reportPeriod),
    };

    for (const site of (sites ?? []) as SiteRow[]) {
      try {
        const result = await generateMonthlyReport({
          siteId: site.id,
          userId: null,
          reportPeriod,
          source: "auto",
        });

        if (result.skipped) {
          results.push({
            siteId: site.id,
            siteName: site.name,
            status: "skipped",
            reportId: result.reportId,
          });
          continue;
        }

        orgSummaries[org.id].generated += 1;
        results.push({
          siteId: site.id,
          siteName: site.name,
          status: "generated",
          reportId: result.reportId,
        });
      } catch (error) {
        orgSummaries[org.id].failed += 1;
        results.push({
          siteId: site.id,
          siteName: site.name,
          status: "failed",
          error: error instanceof Error ? error.message : "Generation failed",
        });
      }
    }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  for (const [orgId, summary] of Object.entries(orgSummaries)) {
    if (summary.generated === 0 && summary.failed === 0) {
      continue;
    }

    await notifyMonthlyReportReady({
      organizationId: orgId,
      periodLabel: summary.periodLabel,
      generatedCount: summary.generated,
      failedCount: summary.failed,
      portalUrl: `${appUrl}/admin/reports`,
    });
  }

  return {
    reportPeriod,
    processed: results.length,
    generated: results.filter((r) => r.status === "generated").length,
    skipped: results.filter((r) => r.status === "skipped").length,
    failed: results.filter((r) => r.status === "failed").length,
    results,
  };
}
