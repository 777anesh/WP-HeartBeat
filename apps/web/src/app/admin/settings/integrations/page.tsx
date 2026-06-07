import { SlackIntegrationForm } from "@/components/admin/slack-integration-form";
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

export default async function IntegrationsPage() {
  const profile = await getProfile();
  const supabase = createClient();

  let slackEnabled = false;
  let slackWebhook = "";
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
      .select("slack_alerts_enabled, slack_webhook_url")
      .eq("id", profile.organization_id)
      .single();

    if (data) {
      slackEnabled = data.slack_alerts_enabled ?? false;
      slackWebhook = data.slack_webhook_url ?? "";
    }
  }

  return (
    <PageShell
      title="Integrations"
      subtitle="Connect third-party alert channels"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Slack</CardTitle>
          <CardDescription>
            Mirror portal alerts to a Slack channel via incoming webhook.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!profile?.organization_id ? (
            <p className="text-sm text-muted-foreground">
              Complete organization setup first.
            </p>
          ) : (
            <SlackIntegrationForm
              enabled={slackEnabled}
              webhookUrl={slackWebhook}
            />
          )}
        </CardContent>
      </Card>
    </PageShell>
  );
}
