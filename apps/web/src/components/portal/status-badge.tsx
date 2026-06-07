import type { SiteDisplayStatus } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

const STYLES: Record<SiteDisplayStatus, string> = {
  up: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  down: "bg-red-50 text-red-700 ring-red-600/20",
  degraded: "bg-amber-50 text-amber-700 ring-amber-600/20",
  disconnected: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

const LABELS: Record<SiteDisplayStatus, string> = {
  up: "Up",
  down: "Down",
  degraded: "Degraded",
  disconnected: "Disconnected",
};

export function StatusBadge({ status }: { status: SiteDisplayStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        STYLES[status]
      )}
    >
      {LABELS[status]}
    </span>
  );
}
