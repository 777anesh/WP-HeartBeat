import Link from "next/link";
import { Download, FileText } from "lucide-react";

import { PageShell } from "@/components/portal/page-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ReportSummary } from "@/lib/reports/types";

type ReportsPageProps = {
  searchParams: { generated?: string };
};

function formatPeriod(period: string) {
  const date = new Date(period);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function statusBadge(status: string) {
  const colors: Record<string, string> = {
    completed: "bg-green-100 text-green-800",
    generating: "bg-blue-100 text-blue-800",
    failed: "bg-red-100 text-red-800",
    pending: "bg-gray-100 text-gray-800",
  };
  return colors[status] ?? colors.pending;
}

export default async function AdminReportsPage({ searchParams }: ReportsPageProps) {
  const profile = await getProfile();
  const supabase = createClient();

  let unreadAlerts = 0;

  if (profile) {
    const { count } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("profile_id", profile.id)
      .is("read_at", null);
    unreadAlerts = count ?? 0;
  }

  let reports: Array<{
    id: string;
    site_id: string;
    report_period: string;
    status: string;
    summary: ReportSummary | null;
    generated_at: string | null;
    error_message: string | null;
    pdf_storage_path: string | null;
    source: string;
  }> = [];
  let siteNames: Record<string, { name: string; url: string }> = {};

  if (profile?.organization_id) {
    type ReportRow = {
      id: string;
      site_id: string;
      report_period: string;
      status: string;
      summary: ReportSummary | null;
      generated_at: string | null;
      error_message: string | null;
      pdf_storage_path: string | null;
      source: string;
    };

    const { data } = await supabase
      .from("monthly_reports")
      .select(
        "id, site_id, report_period, status, summary, generated_at, error_message, pdf_storage_path, source"
      )
      .eq("organization_id", profile.organization_id)
      .order("report_period", { ascending: false });

    reports = ((data ?? []) as ReportRow[]).map((row) => ({
      id: row.id,
      site_id: row.site_id,
      report_period: row.report_period,
      status: row.status,
      summary: row.summary as ReportSummary | null,
      generated_at: row.generated_at,
      error_message: row.error_message,
      pdf_storage_path: row.pdf_storage_path,
      source: row.source ?? "manual",
    }));

    const siteIds = Array.from(new Set(reports.map((report) => report.site_id)));
    if (siteIds.length > 0) {
      const { data: sites } = await supabase
        .from("sites")
        .select("id, name, url")
        .in("id", siteIds);

      siteNames = Object.fromEntries(
        ((sites ?? []) as Array<{ id: string; name: string; url: string }>).map(
          (site) => [site.id, { name: site.name, url: site.url }]
        )
      );
    }
  }

  return (
    <PageShell
      title="Reports"
      subtitle="PageSpeed + SEO snapshots with downloadable PDFs"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          href="/admin/reports/settings"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-input bg-background px-4 text-sm font-medium hover:bg-muted"
        >
          Report settings
        </Link>
        <Link
          href="/admin/sites"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Generate new report
        </Link>
      </div>

      {searchParams.generated ? (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="pt-6 text-sm text-green-800">
            Report generated successfully. Download the PDF below.
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Report history</CardTitle>
          <CardDescription>
            Manual reports generated from the Sites page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!profile?.organization_id ? (
            <p className="text-sm text-muted-foreground">
              Complete organization setup in Supabase first.
            </p>
          ) : reports && reports.length > 0 ? (
            <div className="divide-y">
              {reports.map((report) => {
                const site = siteNames[report.site_id] ?? null;
                const summary = report.summary;

                return (
                  <div
                    key={report.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <p className="font-medium">
                          {site?.name ?? "Unknown site"} —{" "}
                          {formatPeriod(report.report_period)}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusBadge(report.status)}`}
                        >
                          {report.status}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            report.source === "auto"
                              ? "bg-violet-100 text-violet-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {report.source === "auto" ? "Auto" : "Manual"}
                        </span>
                      </div>
                      {summary ? (
                        <p className="text-sm text-muted-foreground">
                          Performance {summary.performanceScore ?? "—"}/100 · SEO{" "}
                          {summary.seoScore}/100
                        </p>
                      ) : null}
                      {report.error_message ? (
                        <p className="text-sm text-destructive">
                          {report.error_message}
                        </p>
                      ) : null}
                      {report.generated_at ? (
                        <p className="text-xs text-muted-foreground">
                          Generated {new Date(report.generated_at).toLocaleString()}
                        </p>
                      ) : null}
                    </div>
                    {report.status === "completed" && report.pdf_storage_path ? (
                      <a
                        href={`/api/reports/${report.id}/pdf`}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        <Download className="h-4 w-4" />
                        Download PDF
                      </a>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No reports yet. Go to{" "}
              <Link href="/admin/sites" className="text-primary hover:underline">
                Sites
              </Link>{" "}
              and click Generate report.
            </p>
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}
