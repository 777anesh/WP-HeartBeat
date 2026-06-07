"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Client = {
  id: string;
  name: string;
  email: string | null;
  company: string | null;
  notes: string | null;
  site_count?: number;
};

export function ClientsPanel({ initialClients }: { initialClients: Client[] }) {
  const router = useRouter();
  const [clients, setClients] = useState(initialClients);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, company }),
    });
    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Failed to add client");
      return;
    }

    setClients((prev) => [...prev, data.client]);
    setName("");
    setEmail("");
    setCompany("");
    router.refresh();
  }

  async function handleDelete(clientId: string, clientName: string) {
    if (!confirm(`Delete client "${clientName}"? Sites will be unlinked.`)) return;
    await fetch(`/api/clients/${clientId}`, { method: "DELETE" });
    setClients((prev) => prev.filter((c) => c.id !== clientId));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form className="grid gap-4 md:grid-cols-4" onSubmit={handleAdd}>
        <div className="space-y-2">
          <Label htmlFor="client-name">Client name</Label>
          <Input
            id="client-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client-email">Email</Label>
          <Input
            id="client-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client-company">Company</Label>
          <Input
            id="client-company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={loading}>
            {loading ? "Adding…" : "Add client"}
          </Button>
        </div>
        {error ? (
          <p className="text-sm text-destructive md:col-span-4">{error}</p>
        ) : null}
      </form>

      <div className="divide-y divide-border/80 rounded-lg border border-border/80">
        {clients.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">No clients yet.</p>
        ) : (
          clients.map((client) => (
            <div
              key={client.id}
              className="flex items-center justify-between gap-4 p-4"
            >
              <div>
                <p className="font-medium">{client.name}</p>
                <p className="text-sm text-muted-foreground">
                  {[client.company, client.email].filter(Boolean).join(" · ") ||
                    "No contact details"}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleDelete(client.id, client.name)}
              >
                Delete
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
