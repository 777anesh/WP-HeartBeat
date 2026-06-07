"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ClientOption = { id: string; name: string };

type AddSiteFormProps = {
  clients?: ClientOption[];
};

export function AddSiteForm({ clients = [] }: AddSiteFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [clientId, setClientId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch("/api/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, url, client_id: clientId || null }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(data.error ?? "Failed to add site");
      setLoading(false);
      return;
    }

    setName("");
    setUrl("");
    setClientId("");
    router.refresh();
    setLoading(false);
  }

  return (
    <form className="grid gap-4 md:grid-cols-3" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="site-name">Site name</Label>
        <Input
          id="site-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Client Site"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="site-url">URL</Label>
        <Input
          id="site-url"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://example.com"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="site-client">Client</Label>
        <select
          id="site-client"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
        >
          <option value="">No client</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
      </div>
      <div className="md:col-span-3 flex items-center gap-3">
        <Button type="submit" disabled={loading}>
          {loading ? "Adding…" : "Add site"}
        </Button>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </form>
  );
}
