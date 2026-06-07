import { Sparkline } from "@/components/portal/sparkline";
import { cn } from "@/lib/utils";

type StatCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trendUp?: boolean;
  sparkline?: number[];
  sparkColor?: string;
  className?: string;
};

export function StatCard({
  title,
  value,
  subtitle,
  trend,
  trendUp,
  sparkline,
  sparkColor,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/80 bg-card p-5 shadow-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
          {subtitle ? (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          ) : null}
          {trend ? (
            <p
              className={cn(
                "text-xs font-medium",
                trendUp ? "text-emerald-600" : "text-red-600"
              )}
            >
              {trend}
            </p>
          ) : null}
        </div>
        {sparkline ? (
          <Sparkline data={sparkline} color={sparkColor} />
        ) : null}
      </div>
    </div>
  );
}
