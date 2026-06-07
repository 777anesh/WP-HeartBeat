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

function formatType(type: string) {
  return type.replace(/_/g, " ");
}

export default async function AdminNotificationsPage() {
  const profile = await getProfile();
  const supabase = createClient();

  type NotificationRow = {
    id: string;
    type: string;
    title: string;
    body: string | null;
    read_at: string | null;
    created_at: string;
    site_id: string | null;
  };

  let notifications: Array<NotificationRow & { siteName: string | null }> = [];

  if (profile) {
    const { data } = await supabase
      .from("notifications")
      .select("id, type, title, body, read_at, created_at, site_id")
      .eq("profile_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50);

    const rows = (data ?? []) as NotificationRow[];
    const siteIds = Array.from(
      new Set(rows.map((row) => row.site_id).filter(Boolean))
    ) as string[];

    let siteNames: Record<string, string> = {};
    if (siteIds.length > 0) {
      const { data: sites } = await supabase
        .from("sites")
        .select("id, name")
        .in("id", siteIds);
      siteNames = Object.fromEntries(
        ((sites ?? []) as Array<{ id: string; name: string }>).map((site) => [
          site.id,
          site.name,
        ])
      );
    }

    notifications = rows.map((row) => ({
      ...row,
      siteName: row.site_id ? siteNames[row.site_id] ?? null : null,
    }));
  }

  const unreadAlerts = notifications.filter((n) => !n.read_at).length;

  return (
    <PageShell
      title="Alerts"
      subtitle="In-app alerts for uptime and performance events. Email copies sent via SMTP."
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Recent alerts</CardTitle>
          <CardDescription>
            Uptime down/recovered and performance degradation alerts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {notifications && notifications.length > 0 ? (
            <div className="divide-y">
              {notifications.map((notification) => (
                  <div key={notification.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-medium">
                          {notification.title}
                          {!notification.read_at ? (
                            <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                              New
                            </span>
                          ) : null}
                        </p>
                        {notification.siteName ? (
                          <p className="text-sm text-muted-foreground">{notification.siteName}</p>
                        ) : null}
                        {notification.body ? (
                          <p className="mt-1 text-sm">{notification.body}</p>
                        ) : null}
                        <p className="mt-1 text-xs capitalize text-muted-foreground">
                          {formatType(notification.type)} ·{" "}
                          {new Date(notification.created_at).toLocaleString()}
                        </p>
                      </div>
                      {!notification.read_at ? (
                        <form action={`/api/notifications/${notification.id}/read`} method="post">
                          <button
                            type="submit"
                            className="text-sm text-primary hover:underline"
                          >
                            Mark read
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No notifications yet. Alerts appear when uptime checks fail or performance drops.
            </p>
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Cron jobs:{" "}
        <code>/api/cron/uptime</code> and <code>/api/cron/pagespeed</code> (see docs/SETUP.md).
      </p>
    </PageShell>
  );
}
