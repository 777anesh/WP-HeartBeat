import Link from "next/link";
import { FileText } from "lucide-react";

export function MonthlyReportBanner() {
  const month = new Date().toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-emerald-900">
        <span className="font-semibold">Monthly reports for {month}</span> are ready.
        Auto-generation runs on your scheduled day, or generate manually now.
      </p>
      <Link
        href="/admin/sites"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        <FileText className="h-4 w-4" />
        Generate Reports
      </Link>
    </div>
  );
}
