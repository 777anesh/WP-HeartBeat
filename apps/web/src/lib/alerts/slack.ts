export type SlackAlertInput = {
  title: string;
  body: string;
  siteName?: string;
  siteUrl?: string;
  alertType?: string;
  portalUrl?: string;
};

function colorForType(type?: string) {
  switch (type) {
    case "uptime_down":
      return "#ef4444";
    case "uptime_recovered":
      return "#22c55e";
    case "performance_degraded":
      return "#f59e0b";
    case "form_down":
      return "#ef4444";
    case "form_recovered":
      return "#22c55e";
    case "monthly_report_ready":
      return "#3b82f6";
    default:
      return "#64748b";
  }
}

export async function sendSlackAlert(
  webhookUrl: string,
  input: SlackAlertInput
): Promise<void> {
  const fields = [];
  if (input.siteName) {
    fields.push({ type: "mrkdwn", text: `*Site:*\n${input.siteName}` });
  }
  if (input.siteUrl) {
    fields.push({ type: "mrkdwn", text: `*URL:*\n${input.siteUrl}` });
  }

  const blocks: Record<string, unknown>[] = [
    {
      type: "header",
      text: { type: "plain_text", text: input.title, emoji: true },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: input.body },
    },
  ];

  if (fields.length > 0) {
    blocks.push({ type: "section", fields });
  }

  if (input.portalUrl) {
    blocks.push({
      type: "actions",
      elements: [
        {
          type: "button",
          text: { type: "plain_text", text: "Open portal" },
          url: input.portalUrl,
        },
      ],
    });
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      attachments: [
        {
          color: colorForType(input.alertType),
          blocks,
        },
      ],
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Slack webhook failed (${response.status}): ${text.slice(0, 120)}`);
  }
}

export async function sendSlackTest(webhookUrl: string): Promise<void> {
  await sendSlackAlert(webhookUrl, {
    title: "WP Client Monitor — test alert",
    body: "Slack integration is working. You will receive uptime, form, performance, and report alerts here.",
    alertType: "test",
  });
}
