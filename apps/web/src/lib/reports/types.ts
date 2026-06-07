import type { PageSpeedReport } from "@/lib/pagespeed/types";
import type { SeoAuditResult } from "@/lib/seo/types";

export type ReportSummary = {
  performanceScore: number | null;
  seoScore: number;
  mobilePerformance: number | null;
  desktopPerformance: number | null;
  executiveSummary?: string;
  whatChanged?: string[];
  priorities?: string[];
  highlights: string[];
  recommendations: string[];
};

export type MonthlyReportPayload = {
  siteName: string;
  siteUrl: string;
  organizationName: string;
  reportPeriod: string;
  generatedAt: string;
  pagespeed: PageSpeedReport;
  seo: SeoAuditResult;
  summary: ReportSummary;
};

export type ReportStatus = "pending" | "generating" | "completed" | "failed";

export type MonthlyReport = {
  id: string;
  site_id: string;
  organization_id: string;
  report_period: string;
  status: ReportStatus;
  pagespeed_data: PageSpeedReport | null;
  seo_data: SeoAuditResult | null;
  summary: ReportSummary | null;
  pdf_storage_path: string | null;
  error_message: string | null;
  generated_by: string | null;
  generated_at: string | null;
  created_at: string;
};
