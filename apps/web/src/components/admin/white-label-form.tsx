"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type WhiteLabelFormProps = {
  initial: {
    white_label_enabled: boolean;
    brand_name: string | null;
    brand_logo_url: string | null;
    support_email: string | null;
  };
};

export function WhiteLabelForm({ initial }: WhiteLabelFormProps) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial.white_label_enabled);
  const [brandName, setBrandName] = useState(initial.brand_name ?? "");
  const [logoUrl, setLogoUrl] = useState(initial.brand_logo_url ?? "");
  const [supportEmail, setSupportEmail] = useState(initial.support_email ?? "");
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
        white_label_enabled: enabled,
        brand_name: brandName || null,
        brand_logo_url: logoUrl || null,
        support_email: supportEmail || null,
      }),
    });

    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Failed to save");
      return;
    }

    setMessage("White-label settings saved.");
    router.refresh();
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        Enable white-label branding in the portal sidebar
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="brand-name">Brand name</Label>
          <Input
            id="brand-name"
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Your Agency Name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="logo-url">Logo URL</Label>
          <Input
            id="logo-url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="support-email">Support email (help button)</Label>
          <Input
            id="support-email"
            type="email"
            value={supportEmail}
            onChange={(e) => setSupportEmail(e.target.value)}
            placeholder="support@youragency.com"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save white-label"}
        </Button>
        {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </form>
  );
}
