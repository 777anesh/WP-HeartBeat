"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SlackIntegrationFormProps = {
  enabled: boolean;
  webhookUrl: string;
};

export function SlackIntegrationForm({
  enabled,
  webhookUrl,
}: SlackIntegrationFormProps) {
  const router = useRouter();
  const [slackEnabled, setSlackEnabled] = useState(enabled);
  const [webhook, setWebhook] = useState(webhookUrl);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const response = await fetch("/api/organizations/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slack_alerts_enabled: slackEnabled,
        slack_webhook_url: webhook.trim() || null,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Failed to save");
      setLoading(false);
      return;
    }

    setMessage("Slack settings saved.");
    router.refresh();
    setLoading(false);
  }

  async function handleTest() {
    setTesting(true);
    setError(null);
    setMessage(null);

    const response = await fetch("/api/integrations/slack/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ webhook_url: webhook.trim() }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Test failed");
      setTesting(false);
      return;
    }

    setMessage("Test message sent to Slack.");
    setTesting(false);
  }

  return (
    <div className="space-y-6">
      <form className="space-y-4" onSubmit={handleSave}>
        <div className="flex items-center gap-3">
          <input
            id="slack-enabled"
            type="checkbox"
            checked={slackEnabled}
            onChange={(event) => setSlackEnabled(event.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          <Label htmlFor="slack-enabled" className="font-normal">
            Send alerts to Slack (uptime, forms, performance, monthly reports)
          </Label>
        </div>

        <div className="space-y-2">
          <Label htmlFor="slack-webhook">Incoming Webhook URL</Label>
          <Input
            id="slack-webhook"
            type="url"
            placeholder="https://hooks.slack.com/services/..."
            value={webhook}
            onChange={(event) => setWebhook(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Create at{" "}
            <a
              href="https://api.slack.com/messaging/webhooks"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              Slack Incoming Webhooks
            </a>
            . Email and in-app alerts still fire when Slack is enabled.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={loading}>
            {loading ? "Saving…" : "Save"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={testing || !webhook.trim()}
            onClick={handleTest}
          >
            {testing ? "Sending…" : "Send test message"}
          </Button>
        </div>
      </form>

      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
