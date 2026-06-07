"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pause, Play, RefreshCw, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ClientOption = { id: string; name: string };

type SiteActionsMenuProps = {
  siteId: string;
  siteName: string;
  siteUrl: string;
  status: string;
  clientId: string | null;
  clients: ClientOption[];
};

export function SiteActionsMenu({
  siteId,
  siteName,
  siteUrl,
  status,
  clientId,
  clients,
}: SiteActionsMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(siteName);
  const [url, setUrl] = useState(siteUrl);
  const [selectedClient, setSelectedClient] = useState(clientId ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newSecret, setNewSecret] = useState<string | null>(null);

  async function patch(body: Record<string, unknown>) {
    setLoading(true);
    setError(null);
    const response = await fetch(`/api/sites/${siteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error ?? "Update failed");
      return null;
    }
    router.refresh();
    return data.site;
  }

  async function handleSaveEdit() {
    await patch({
      name,
      url,
      client_id: selectedClient || null,
    });
    setEditing(false);
    setOpen(false);
  }

  async function handleTogglePause() {
    await patch({ status: status === "paused" ? "active" : "paused" });
    setOpen(false);
  }

  async function handleRotateSecret() {
    const site = await patch({ rotate_secret: true });
    if (site?.plugin_secret) {
      setNewSecret(site.plugin_secret);
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete site "${siteName}"? This cannot be undone.`)) return;
    setLoading(true);
    const response = await fetch(`/api/sites/${siteId}`, { method: "DELETE" });
    setLoading(false);
    if (!response.ok) {
      const data = await response.json();
      setError(data.error ?? "Delete failed");
      return;
    }
    router.refresh();
    setOpen(false);
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input text-muted-foreground hover:bg-muted"
        onClick={() => setOpen((value) => !value)}
        aria-label="Site actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open ? (
        <div className="absolute right-0 z-20 mt-1 w-64 rounded-lg border border-border bg-card p-2 shadow-lg">
          {editing ? (
            <div className="space-y-3 p-2">
              <div className="space-y-1">
                <Label htmlFor={`edit-name-${siteId}`}>Name</Label>
                <Input
                  id={`edit-name-${siteId}`}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`edit-url-${siteId}`}>URL</Label>
                <Input
                  id={`edit-url-${siteId}`}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`edit-client-${siteId}`}>Client</Label>
                <select
                  id={`edit-client-${siteId}`}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={selectedClient}
                  onChange={(e) => setSelectedClient(e.target.value)}
                >
                  <option value="">No client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSaveEdit} disabled={loading}>
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
                onClick={() => setEditing(true)}
              >
                Edit site
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
                onClick={handleTogglePause}
                disabled={loading}
              >
                {status === "paused" ? (
                  <>
                    <Play className="h-4 w-4" /> Resume monitoring
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4" /> Pause monitoring
                  </>
                )}
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted"
                onClick={handleRotateSecret}
                disabled={loading}
              >
                <RefreshCw className="h-4 w-4" /> Rotate plugin secret
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                onClick={handleDelete}
                disabled={loading}
              >
                <Trash2 className="h-4 w-4" /> Delete site
              </button>
            </div>
          )}
          {newSecret ? (
            <p className="mt-2 rounded-md bg-amber-50 p-2 text-xs text-amber-900">
              New secret (copy to WP Heartbeat):{" "}
              <code className="break-all">{newSecret}</code>
            </p>
          ) : null}
          {error ? (
            <p className="mt-2 text-xs text-destructive">{error}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
