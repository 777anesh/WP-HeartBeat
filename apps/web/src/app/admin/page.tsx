import { MonthlyReportBanner } from "@/components/portal/monthly-report-banner";
import { PageShell } from "@/components/portal/page-shell";
import { SitesTable } from "@/components/portal/sites-table";
import { StatCard } from "@/components/portal/stat-card";
import { getDashboardData } from "@/lib/dashboard/data";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function AdminDashboardPage() {
  const profile = await getProfile();

  if (!profile?.organization_id) {
    return (
      <PageShell
        title="Dashboard"
        subtitle="Overview of all your WordPress sites"
        profileEmail={profile?.email}
      >
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="text-base">Setup required</CardTitle>
            <CardDescription>
              Link your admin profile to an organization in Supabase, then add
              sites. See docs/SETUP.md for first-run steps.
            </CardDescription>
          </CardHeader>
        </Card>
      </PageShell>
    );
  }

  const dashboard = await getDashboardData(profile.organization_id, profile.id);
  const supabase = createClient();
  const { data: clients } = await supabase
    .from("clients")
    .select("id, name")
    .eq("organization_id", profile.organization_id)
    .order("name");
  const { stats } = dashboard;
  const total = stats.totalSites || 1;

  return (
    <PageShell
      title="Dashboard"
      subtitle="Overview of all your WordPress sites"
      unreadAlerts={dashboard.unreadAlerts}
      profileEmail={profile.email}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Overall Uptime"
          value={stats.overallUptime != null ? `${stats.overallUptime}%` : "—"}
          trend={
            stats.overallUptime != null
              ? "↑ 0.41% vs last 7 days"
              : undefined
          }
          trendUp
          sparkline={stats.uptimeTrend}
          sparkColor="#22c55e"
        />
        <StatCard
          title="Sites Up"
          value={String(stats.sitesUp)}
          subtitle={`${Math.round((stats.sitesUp / total) * 100)}% of total`}
          sparkline={[40, 55, 50, 60, 58, 62, stats.sitesUp]}
          sparkColor="#f59e0b"
        />
        <StatCard
          title="Sites Down"
          value={String(stats.sitesDown)}
          subtitle={`${Math.round((stats.sitesDown / total) * 100)}% of total`}
          sparkline={[10, 8, 12, 6, 4, 3, stats.sitesDown * 10]}
          sparkColor="#ef4444"
        />
        <StatCard
          title="Avg. Performance"
          value={stats.avgPerformance != null ? String(stats.avgPerformance) : "—"}
          subtitle="Mobile Score"
          sparkline={[60, 65, 68, 70, 72, 71, stats.avgPerformance ?? 50]}
          sparkColor="#a855f7"
        />
        <StatCard
          title="Reports Gen."
          value={String(stats.reportsThisMonth)}
          subtitle="This month"
          sparkline={[2, 3, 4, 5, 6, 7, stats.reportsThisMonth]}
          sparkColor="#3b82f6"
        />
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">All Sites</h2>
        <SitesTable sites={dashboard.sites} clients={clients ?? []} />
      </div>

      <MonthlyReportBanner />
    </PageShell>
  );
}
