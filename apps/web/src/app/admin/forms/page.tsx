import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { PageShell } from "@/components/portal/page-shell";
import { StatusBadge } from "@/components/portal/status-badge";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function formDisplayStatus(status: string): "up" | "down" | "disconnected" {
  if (status === "ok") return "up";
  if (status === "down") return "down";
  return "disconnected";
}

function formatPlugin(type: string) {
  if (type === "cf7") return "Contact Form 7";
  if (type === "wpforms") return "WPForms";
  return type;
}

export default async function AdminFormsPage() {
  const profile = await getProfile();
  const supabase = createClient();

  type FormRow = {
    id: string;
    name: string;
    plugin_type: string;
    page_url: string;
    status: string;
    last_checked_at: string | null;
    last_error: string | null;
    sites: { name: string; url: string } | null;
  };

  let forms: FormRow[] = [];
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
    const { data } = await supabase
      .from("monitored_forms")
      .select(
        "id, name, plugin_type, page_url, status, last_checked_at, last_error, sites!inner(name, url)"
      )
      .eq("enabled", true)
      .order("name");

    if (data) {
      forms = data.map((row) => {
        const site = Array.isArray(row.sites) ? row.sites[0] : row.sites;
        return {
          id: row.id,
          name: row.name,
          plugin_type: row.plugin_type,
          page_url: row.page_url,
          status: row.status,
          last_checked_at: row.last_checked_at,
          last_error: row.last_error,
          sites: site ?? null,
        };
      });
    }
  }

  const downCount = forms.filter((form) => form.status === "down").length;

  return (
    <PageShell
      title="Forms"
      subtitle="Contact forms discovered by WP Heartbeat on client sites"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription>Monitored</CardDescription>
            <CardTitle className="text-2xl">{forms.length}</CardTitle>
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
            <CardDescription>Check interval</CardDescription>
            <CardTitle className="text-2xl">6h</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Monitored forms</CardTitle>
          <CardDescription>
            Install WP Heartbeat on client sites with CF7 or WPForms. Forms sync
            hourly; the portal checks form pages every 6 hours.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!profile?.organization_id ? (
            <p className="text-sm text-muted-foreground">
              Complete organization setup in Supabase first.
            </p>
          ) : forms.length > 0 ? (
            <div className="divide-y divide-border/80">
              {forms.map((form) => (
                <div
                  key={form.id}
                  className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{form.name}</p>
                      <StatusBadge status={formDisplayStatus(form.status)} />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {form.sites?.name} · {formatPlugin(form.plugin_type)}
                    </p>
                    <a
                      href={form.page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      {form.page_url}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {form.last_error ? (
                      <p className="text-xs text-red-600">{form.last_error}</p>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {form.last_checked_at
                      ? `Checked ${new Date(form.last_checked_at).toLocaleString()}`
                      : "Not checked yet"}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No forms yet. Install WP Heartbeat on a site with Contact Form 7 or
              WPForms, then click <strong>Sync forms now</strong> in WordPress.
            </p>
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Plugin: <code>plugins/wp-heartbeat/</code> ·{" "}
        <Link href="/admin/sites" className="text-primary hover:underline">
          Sites
        </Link>
      </p>
    </PageShell>
  );
}
