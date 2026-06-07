import Link from "next/link";

import { ReportSettingsForm } from "@/components/admin/report-settings-form";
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

export default async function ReportSettingsPage() {
  const profile = await getProfile();
  const supabase = createClient();

  let settings = {
    auto_reports_enabled: true,
    auto_reports_day: 1,
  };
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
      .from("organizations")
      .select("auto_reports_enabled, auto_reports_day")
      .eq("id", profile.organization_id)
      .single();

    if (data) {
      settings = {
        auto_reports_enabled: data.auto_reports_enabled ?? true,
        auto_reports_day: data.auto_reports_day ?? 1,
      };
    }
  }

  return (
    <PageShell
      title="Report settings"
      subtitle="Configure automatic monthly PDF generation"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Automatic monthly reports</CardTitle>
          <CardDescription>
            On the scheduled day each month, the system generates PageSpeed + SEO PDFs
            for the previous month and notifies admins via email and in-app alerts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!profile?.organization_id ? (
            <p className="text-sm text-muted-foreground">
              Complete organization setup first.
            </p>
          ) : (
            <ReportSettingsForm
              enabled={settings.auto_reports_enabled}
              day={settings.auto_reports_day}
            />
          )}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Cron endpoint: <code>/api/cron/monthly-reports</code> ·{" "}
        <Link href="/admin/reports" className="text-primary hover:underline">
          Back to reports
        </Link>
      </p>
    </PageShell>
  );
}
