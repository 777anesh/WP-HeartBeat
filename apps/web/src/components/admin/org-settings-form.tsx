"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type OrgSettingsFormProps = {
  initial: {
    name: string;
    timezone: string;
    plan_name: string;
    site_limit: number;
    alert_email_enabled: boolean;
    status_page_enabled: boolean;
    slug: string;
  };
};

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Australia/Sydney",
];

export function OrgSettingsForm({ initial }: OrgSettingsFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [timezone, setTimezone] = useState(initial.timezone);
  const [planName, setPlanName] = useState(initial.plan_name);
  const [siteLimit, setSiteLimit] = useState(String(initial.site_limit));
  const [alertEmail, setAlertEmail] = useState(initial.alert_email_enabled);
  const [statusPage, setStatusPage] = useState(initial.status_page_enabled);
  const appUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ?? "";
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const response = await fetch("/api/organizations/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        timezone,
        plan_name: planName,
        site_limit: Number(siteLimit),
        alert_email_enabled: alertEmail,
        status_page_enabled: statusPage,
      }),
    });

    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Failed to save");
      return;
    }

    setMessage("Settings saved.");
    router.refresh();
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="org-name">Organization name</Label>
          <Input
            id="org-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <select
            id="timezone"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="plan-name">Plan label</Label>
          <Input
            id="plan-name"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="site-limit">Site limit</Label>
          <Input
            id="site-limit"
            type="number"
            min={1}
            max={500}
            value={siteLimit}
            onChange={(e) => setSiteLimit(e.target.value)}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={alertEmail}
          onChange={(e) => setAlertEmail(e.target.checked)}
        />
        Send email alerts to admins (in-app alerts always on for all members)
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={statusPage}
          onChange={(e) => setStatusPage(e.target.checked)}
        />
        Enable public status page
      </label>
      {statusPage ? (
        <p className="text-xs text-muted-foreground">
          Public URL:{" "}
          <code>
            {appUrl}/status/{initial.slug}
          </code>
        </p>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save settings"}
        </Button>
        {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </form>
  );
}
