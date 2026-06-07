"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

type WpHeartbeatConfigProps = {
  siteId: string;
  pluginSecret: string | null;
};

export function WpHeartbeatConfig({
  siteId,
  pluginSecret,
}: WpHeartbeatConfigProps) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(value: string, label: string) {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  }

  if (!pluginSecret) {
    return (
      <p className="text-xs text-muted-foreground">Plugin secret not generated.</p>
    );
  }

  const portalUrl =
    typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="rounded-md border bg-muted/30 p-3 text-xs">
      <p className="mb-2 font-medium text-foreground">WP Heartbeat plugin</p>
      <div className="space-y-1 text-muted-foreground">
        <div className="flex items-center justify-between gap-2">
          <span>Portal URL: {portalUrl}</span>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-primary hover:underline"
            onClick={() => copy(portalUrl, "portal")}
          >
            {copied === "portal" ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            Copy
          </button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">Site ID: {siteId}</span>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-primary hover:underline"
            onClick={() => copy(siteId, "site")}
          >
            {copied === "site" ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            Copy
          </button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">Secret: ••••••••</span>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-primary hover:underline"
            onClick={() => copy(pluginSecret, "secret")}
          >
            {copied === "secret" ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            Copy
          </button>
        </div>
      </div>
    </div>
  );
}
