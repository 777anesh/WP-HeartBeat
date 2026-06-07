import { sendSlackAlert } from "@/lib/alerts/slack";
import { createAdminClient } from "@/lib/supabase/admin";

export async function notifySlackIfEnabled(
  organizationId: string,
  input: {
    title: string;
    body: string;
    siteName?: string;
    siteUrl?: string;
    alertType?: string;
  }
) {
  const admin = createAdminClient();
  const { data: org } = await admin
    .from("organizations")
    .select("slack_alerts_enabled, slack_webhook_url")
    .eq("id", organizationId)
    .single();

  if (!org?.slack_alerts_enabled || !org.slack_webhook_url) {
    return { sent: false };
  }

  const portalUrl = process.env.NEXT_PUBLIC_APP_URL
    ? `${process.env.NEXT_PUBLIC_APP_URL}/admin/notifications`
    : undefined;

  try {
    await sendSlackAlert(org.slack_webhook_url, {
      ...input,
      portalUrl,
    });
    return { sent: true };
  } catch {
    return { sent: false };
  }
}
