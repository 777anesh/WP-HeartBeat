import { PageShell } from "@/components/portal/page-shell";
import { PerformanceRing } from "@/components/portal/performance-ring";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function AdminPerformancePage() {
  const profile = await getProfile();
  const supabase = createClient();

  type SiteRow = {
    id: string;
    name: string;
    url: string;
    last_performance_score: number | null;
    last_pagespeed_at: string | null;
  };

  type CheckRow = {
    site_id: string;
    result: string;
    details: { mobile?: number; desktop?: number; avg?: number } | null;
    created_at: string;
    sites: { name: string } | null;
  };

  let sites: SiteRow[] = [];
  let checks: CheckRow[] = [];

  if (profile?.organization_id) {
    const { data: siteData } = await supabase
      .from("sites")
      .select("id, name, url, last_performance_score, last_pagespeed_at")
      .eq("organization_id", profile.organization_id)
      .order("name");
    sites = siteData ?? [];

    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: checkData } = await supabase
      .from("site_checks")
      .select("site_id, result, details, created_at, sites!inner(name, organization_id)")
      .eq("check_type", "pagespeed")
      .eq("sites.organization_id", profile.organization_id)
      .gte("created_at", since7d)
      .order("created_at", { ascending: false })
      .limit(30);

    checks = (checkData ?? []).map((row) => {
      const site = Array.isArray(row.sites) ? row.sites[0] : row.sites;
      return {
        ...row,
        details: row.details as CheckRow["details"],
        sites: site ?? null,
      };
    });
  }

  const scores = sites
    .map((s) => s.last_performance_score)
    .filter((s): s is number => s != null);
  const avg =
    scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null;

  return (
    <PageShell
      title="Performance"
      subtitle="Daily PageSpeed snapshots and mobile performance scores"
      profileEmail={profile?.email}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Avg score</CardDescription>
            <CardTitle className="text-2xl">{avg ?? "—"}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Sites tracked</CardDescription>
            <CardTitle className="text-2xl">{sites.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Checks (7d)</CardDescription>
            <CardTitle className="text-2xl">{checks.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Site scores</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/80">
          {sites.map((site) => (
            <div key={site.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
              <div>
                <p className="font-medium">{site.name}</p>
                <p className="text-sm text-muted-foreground">
                  {site.last_pagespeed_at
                    ? `Last check ${new Date(site.last_pagespeed_at).toLocaleString()}`
                    : "Not checked yet"}
                </p>
              </div>
              <PerformanceRing score={site.last_performance_score} size={44} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Recent PageSpeed runs</CardTitle>
          <CardDescription>Last 7 days</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border/80">
          {checks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No PageSpeed checks yet.</p>
          ) : (
            checks.map((check, index) => (
              <div key={`${check.site_id}-${check.created_at}-${index}`} className="flex justify-between py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="font-medium">{check.sites?.name ?? "Site"}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(check.created_at).toLocaleString()}
                  </p>
                </div>
                <p className="text-sm font-medium">
                  {check.details?.avg ?? check.result} / 100
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}
