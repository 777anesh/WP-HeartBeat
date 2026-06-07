import { ClientsPanel } from "@/components/admin/clients-panel";
import { PageShell } from "@/components/portal/page-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminClientsPage() {
  const profile = await getProfile();
  const supabase = createClient();

  let clients: Array<{
    id: string;
    name: string;
    email: string | null;
    company: string | null;
    notes: string | null;
  }> = [];
  let unreadAlerts = 0;

  if (profile) {
    const { count } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("profile_id", profile.id)
      .is("read_at", null);
    unreadAlerts = count ?? 0;
  }

  if (profile?.organization_id) {
    const { data } = await supabase
      .from("clients")
      .select("id, name, email, company, notes")
      .eq("organization_id", profile.organization_id)
      .order("name");
    clients = data ?? [];
  }

  return (
    <PageShell
      title="Clients"
      subtitle="Group sites under client accounts for your agency"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Client accounts</CardTitle>
          <CardDescription>
            Assign clients when adding or editing sites. Members cannot manage
            clients.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ClientsPanel initialClients={clients} />
        </CardContent>
      </Card>
    </PageShell>
  );
}
