import { fetchPageSpeedReport } from "@/lib/pagespeed/client";
import { runSeoAudit } from "@/lib/seo/audit";
import { buildReportPdf } from "@/lib/reports/pdf";
import { getIncidentSummaryForPeriod } from "@/lib/monitoring/incidents";
import { buildReportNarrative } from "@/lib/reports/narrative";
import {
  firstDayOfMonth,
  formatReportPeriod,
  periodRange,
  priorMonthPeriod,
} from "@/lib/reports/period";
import type { ReportSummary } from "@/lib/reports/types";
import type { SeoAuditResult } from "@/lib/seo/types";
import type { MonthlyReportPayload } from "@/lib/reports/types";
import { createAdminClient } from "@/lib/supabase/admin";

export type ReportSource = "manual" | "auto";

export async function generateMonthlyReport(input: {
  siteId: string;
  userId?: string | null;
  reportPeriod?: string;
  source?: ReportSource;
}) {
  const admin = createAdminClient();
  const source = input.source ?? "manual";

  const { data: site, error: siteError } = await admin
    .from("sites")
    .select("id, name, url, organization_id, status")
    .eq("id", input.siteId)
    .single();

  if (siteError || !site) {
    throw new Error("Site not found.");
  }

  if (site.status === "paused") {
    throw new Error("Site is paused — skipping report generation.");
  }

  const { data: organization } = await admin
    .from("organizations")
    .select("name")
    .eq("id", site.organization_id)
    .single();

  const reportPeriod = input.reportPeriod ?? firstDayOfMonth();

  const { data: existing } = await admin
    .from("monthly_reports")
    .select("id, status")
    .eq("site_id", site.id)
    .eq("report_period", reportPeriod)
    .maybeSingle();

  let reportId = existing?.id;

  if (existing?.status === "generating") {
    throw new Error("A report is already being generated for this period.");
  }

  if (existing?.status === "completed" && source === "auto") {
    return {
      reportId: existing.id,
      storagePath: null,
      skipped: true as const,
    };
  }

  if (existing) {
    const { error: resetError } = await admin
      .from("monthly_reports")
      .update({
        status: "generating",
        error_message: null,
        generated_by: input.userId ?? null,
        source,
      })
      .eq("id", existing.id);

    if (resetError) {
      throw new Error(resetError.message);
    }
  } else {
    const { data: created, error: createError } = await admin
      .from("monthly_reports")
      .insert({
        site_id: site.id,
        organization_id: site.organization_id,
        report_period: reportPeriod,
        status: "generating",
        generated_by: input.userId ?? null,
        source,
      })
      .select("id")
      .single();

    if (createError || !created) {
      throw new Error(createError?.message ?? "Failed to create report record.");
    }

    reportId = created.id;
  }

  if (!reportId) {
    throw new Error("Report record could not be created.");
  }

  try {
    const [pagespeed, seo] = await Promise.all([
      fetchPageSpeedReport(site.url),
      runSeoAudit(site.url),
    ]);

    const priorPeriod = priorMonthPeriod(reportPeriod);
    const { data: priorReport } = await admin
      .from("monthly_reports")
      .select("summary, seo_data")
      .eq("site_id", site.id)
      .eq("report_period", priorPeriod)
      .eq("status", "completed")
      .maybeSingle();

    const range = periodRange(reportPeriod);
    const incidents = await getIncidentSummaryForPeriod(
      site.id,
      range.start,
      range.end
    );

    const summary = buildReportNarrative(
      pagespeed,
      seo,
      priorReport
        ? {
            summary: priorReport.summary as ReportSummary | null,
            seo_data: priorReport.seo_data as SeoAuditResult | null,
          }
        : null,
      incidents
    );
    const generatedAt = new Date().toISOString();

    const payload: MonthlyReportPayload = {
      siteName: site.name,
      siteUrl: site.url,
      organizationName: organization?.name ?? "Organization",
      reportPeriod: formatReportPeriod(reportPeriod),
      generatedAt: new Date(generatedAt).toLocaleString("en-US"),
      pagespeed,
      seo,
      summary,
    };

    const pdfBuffer = await buildReportPdf(payload);
    const storagePath = `${site.organization_id}/${site.id}/${reportId}.pdf`;

    const { error: uploadError } = await admin.storage
      .from("reports")
      .upload(storagePath, pdfBuffer, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      throw new Error(`PDF upload failed: ${uploadError.message}`);
    }

    const { error: updateError } = await admin
      .from("monthly_reports")
      .update({
        status: "completed",
        pagespeed_data: pagespeed,
        seo_data: seo,
        summary,
        pdf_storage_path: storagePath,
        generated_at: generatedAt,
        error_message: null,
        source,
      })
      .eq("id", reportId);

    if (updateError) {
      throw new Error(updateError.message);
    }

    return {
      reportId,
      storagePath,
      siteName: site.name,
      organizationId: site.organization_id,
      reportPeriod,
      summary,
      skipped: false as const,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Report generation failed.";

    await admin
      .from("monthly_reports")
      .update({
        status: "failed",
        error_message: message,
      })
      .eq("id", reportId);

    throw error;
  }
}
