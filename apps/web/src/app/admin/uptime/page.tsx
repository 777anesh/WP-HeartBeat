import { PageShell } from "@/components/portal/page-shell";
import { StatusBadge } from "@/components/portal/status-badge";
import { getDisplayStatus } from "@/lib/dashboard/site-status";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function AdminUptimePage() {
  const profile = await getProfile();
  const supabase = createClient();

  type SiteRow = {
    id: string;
    name: string;
    url: string;
    uptime_status: string;
    last_uptime_at: string | null;
    plugin_last_seen_at: string | null;
    last_performance_score: number | null;
  };

  type CheckRow = {
    site_id: string;
    result: string;
    response_time_ms: number | null;
    status_code: number | null;
    created_at: string;
    sites: { name: string; url: string } | null;
  };

  let sites: SiteRow[] = [];
  let checks: CheckRow[] = [];
  let unreadAlerts = 0;

  if (profile) {
    const { count } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("profile_id", profile.id)
      .is("read_at", null);
    unreadAlerts = count ?? 0;
  }

  if (profile?.organization_id) {
    const { data: siteData } = await supabase
      .from("sites")
      .select(
        "id, name, url, uptime_status, last_uptime_at, plugin_last_seen_at, last_performance_score"
      )
      .eq("organization_id", profile.organization_id)
      .order("name");
    sites = siteData ?? [];

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: checkData } = await supabase
      .from("site_checks")
      .select("site_id, result, response_time_ms, status_code, created_at, sites!inner(name, url, organization_id)")
      .eq("check_type", "uptime")
      .eq("sites.organization_id", profile.organization_id)
      .gte("created_at", since24h)
      .order("created_at", { ascending: false })
      .limit(50);

    checks = (checkData ?? []).map((row) => {
      const site = Array.isArray(row.sites) ? row.sites[0] : row.sites;
      return { ...row, sites: site ?? null };
    });
  }

  const upCount = sites.filter((s) => s.uptime_status === "up").length;
  const downCount = sites.filter((s) => s.uptime_status === "down").length;

  return (
    <PageShell
      title="Uptime Monitor"
      subtitle="HTTP checks every 5 minutes plus WP Heartbeat plugin signals"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Up</CardDescription>
            <CardTitle className="text-2xl text-emerald-600">{upCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Down</CardDescription>
            <CardTitle className="text-2xl text-red-600">{downCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Checks (24h)</CardDescription>
            <CardTitle className="text-2xl">{checks.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Site status</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/80">
          {sites.map((site) => (
            <div key={site.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
              <div>
                <p className="font-medium">{site.name}</p>
                <p className="text-sm text-muted-foreground">{site.url}</p>
              </div>
              <StatusBadge status={getDisplayStatus(site)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Recent uptime checks</CardTitle>
          <CardDescription>Last 24 hours, newest first</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border/80">
          {checks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No checks yet.</p>
          ) : (
            checks.map((check, index) => (
              <div key={`${check.site_id}-${check.created_at}-${index}`} className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-medium">{check.sites?.name ?? "Site"}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(check.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className={check.result === "up" ? "text-emerald-600" : "text-red-600"}>
                    {check.result.toUpperCase()}
                  </p>
                  <p className="text-muted-foreground">
                    {check.response_time_ms != null ? `${check.response_time_ms}ms` : "—"}
                    {check.status_code ? ` · HTTP ${check.status_code}` : ""}
                  </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}
