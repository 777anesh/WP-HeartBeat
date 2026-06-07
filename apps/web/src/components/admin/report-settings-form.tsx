"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ReportSettingsFormProps = {
  enabled: boolean;
  day: number;
};

export function ReportSettingsForm({ enabled, day }: ReportSettingsFormProps) {
  const router = useRouter();
  const [autoReportsEnabled, setAutoReportsEnabled] = useState(enabled);
  const [autoReportsDay, setAutoReportsDay] = useState(String(day));
  const [loading, setLoading] = useState(false);
  const [runLoading, setRunLoading] = useState(false);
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
        auto_reports_enabled: autoReportsEnabled,
        auto_reports_day: Number(autoReportsDay),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Failed to save settings");
      setLoading(false);
      return;
    }

    setMessage("Settings saved.");
    router.refresh();
    setLoading(false);
  }

  async function handleRunNow() {
    setRunLoading(true);
    setError(null);
    setMessage(null);

    const response = await fetch("/api/reports/run-auto", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ force: true }),
    });

    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Auto report run failed");
      setRunLoading(false);
      return;
    }

    setMessage(
      `Generated ${data.generated} report(s) for ${data.reportPeriod}${
        data.failed > 0 ? ` (${data.failed} failed)` : ""
      }.`
    );
    router.refresh();
    setRunLoading(false);
  }

  return (
    <div className="space-y-6">
      <form className="space-y-4" onSubmit={handleSave}>
        <div className="flex items-center gap-3">
          <input
            id="auto-reports"
            type="checkbox"
            checked={autoReportsEnabled}
            onChange={(event) => setAutoReportsEnabled(event.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          <Label htmlFor="auto-reports" className="font-normal">
            Enable automatic monthly reports for all active sites
          </Label>
        </div>

        <div className="max-w-xs space-y-2">
          <Label htmlFor="auto-day">Run on day of month (1–28)</Label>
          <Input
            id="auto-day"
            type="number"
            min={1}
            max={28}
            value={autoReportsDay}
            onChange={(event) => setAutoReportsDay(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Reports cover the previous month. Cron retries for 7 days after this date.
          </p>
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save settings"}
        </Button>
      </form>

      <div className="border-t border-border/80 pt-4">
        <p className="mb-3 text-sm text-muted-foreground">
          Manually trigger auto-generation for the previous month (all orgs with auto
          enabled, or use force via cron).
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={handleRunNow}
          disabled={runLoading}
        >
          {runLoading ? "Running…" : "Run auto reports now"}
        </Button>
      </div>

      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
