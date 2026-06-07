import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { AddSiteForm } from "@/components/admin/add-site-form";
import { GenerateReportButton } from "@/components/admin/generate-report-button";
import { SiteActionsMenu } from "@/components/admin/site-actions-menu";
import { WpHeartbeatConfig } from "@/components/admin/wp-heartbeat-config";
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

export default async function AdminSitesPage() {
  const profile = await getProfile();
  const supabase = createClient();
  const isAdmin = profile?.role === "admin";

  let sites: Array<{
    id: string;
    name: string;
    url: string;
    status: string;
    uptime_status: string;
    last_performance_score: number | null;
    plugin_last_seen_at: string | null;
    plugin_secret: string | null;
    client_id: string | null;
    clients: { name: string } | null;
  }> = [];
  let clients: Array<{ id: string; name: string }> = [];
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
    const [{ data: siteData }, { data: clientData }] = await Promise.all([
      supabase
        .from("sites")
        .select(
          "id, name, url, status, uptime_status, last_performance_score, plugin_last_seen_at, plugin_secret, client_id, clients(name)"
        )
        .eq("organization_id", profile.organization_id)
        .order("name"),
      supabase
        .from("clients")
        .select("id, name")
        .eq("organization_id", profile.organization_id)
        .order("name"),
    ]);

    sites = (siteData ?? []).map((row) => {
      const client = Array.isArray(row.clients) ? row.clients[0] : row.clients;
      return { ...row, clients: client ?? null };
    });
    clients = clientData ?? [];
  }

  return (
    <PageShell
      title="Sites"
      subtitle="Manage monitored sites and WP Heartbeat plugin connections"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      {isAdmin ? (
        <Card className="border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle>Add site</CardTitle>
            <CardDescription>
              Add a WordPress site, then install the WP Heartbeat plugin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AddSiteForm clients={clients} />
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Your sites</CardTitle>
          <CardDescription>{sites.length} site(s) in your organization</CardDescription>
        </CardHeader>
        <CardContent>
          {!profile?.organization_id ? (
            <p className="text-sm text-muted-foreground">
              Complete organization setup in Supabase first.
            </p>
          ) : sites.length > 0 ? (
            <div className="divide-y divide-border/80">
              {sites.map((site) => (
                <div
                  key={site.id}
                  className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0 lg:flex-row lg:items-start lg:justify-between"
                >
                  <div className="space-y-3">
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <p className="font-medium">{site.name}</p>
                        <StatusBadge status={getDisplayStatus(site)} />
                        {site.status === "paused" ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            Paused
                          </span>
                        ) : null}
                      </div>
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        {site.url}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {site.clients?.name ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Client: {site.clients.name}
                        </p>
                      ) : null}
                    </div>
                    {isAdmin ? (
                      <WpHeartbeatConfig
                        siteId={site.id}
                        pluginSecret={site.plugin_secret}
                      />
                    ) : null}
                  </div>
                  <div className="flex items-start gap-2">
                    {isAdmin ? (
                      <>
                        <GenerateReportButton siteId={site.id} siteName={site.name} />
                        <SiteActionsMenu
                          siteId={site.id}
                          siteName={site.name}
                          siteUrl={site.url}
                          status={site.status}
                          clientId={site.client_id}
                          clients={clients}
                        />
                      </>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No sites yet. Add one above.</p>
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Plugin files: <code>plugins/wp-heartbeat/</code> ·{" "}
        <Link href="/admin" className="text-primary hover:underline">
          Back to dashboard
        </Link>
      </p>
    </PageShell>
  );
}
