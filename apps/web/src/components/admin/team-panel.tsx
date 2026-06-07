"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Member = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: string;
  created_at: string;
};

type TeamPanelProps = {
  members: Member[];
  currentUserId: string;
};

export function TeamPanel({ members, currentUserId }: TeamPanelProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("member");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const response = await fetch("/api/team/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, full_name: fullName, role }),
    });
    const data = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(data.error ?? "Invite failed");
      return;
    }

    setMessage(data.message ?? "Invitation sent.");
    setEmail("");
    setFullName("");
    router.refresh();
  }

  async function changeRole(memberId: string, newRole: string) {
    await fetch(`/api/team/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });
    router.refresh();
  }

  async function removeMember(memberId: string, name: string) {
    if (!confirm(`Remove ${name} from your organization?`)) return;
    await fetch(`/api/team/${memberId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form className="grid gap-4 md:grid-cols-4" onSubmit={invite}>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-name">Name</Label>
          <Input
            id="invite-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-role">Role</Label>
          <select
            id="invite-role"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="member">Member (view only)</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="md:col-span-4 flex items-center gap-3">
          <Button type="submit" disabled={loading}>
            {loading ? "Sending…" : "Invite member"}
          </Button>
          {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </form>

      <div className="divide-y divide-border/80 rounded-lg border border-border/80">
        {members.map((member) => (
          <div
            key={member.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-medium">
                {member.full_name || member.email || "User"}
                {member.id === currentUserId ? " (you)" : ""}
              </p>
              <p className="text-sm text-muted-foreground">{member.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                value={member.role}
                disabled={member.id === currentUserId}
                onChange={(e) => changeRole(member.id, e.target.value)}
              >
                <option value="admin">Admin</option>
                <option value="member">Member</option>
              </select>
              {member.id !== currentUserId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    removeMember(
                      member.id,
                      member.full_name || member.email || "member"
                    )
                  }
                >
                  Remove
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
