import { TeamPanel } from "@/components/admin/team-panel";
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

export default async function AdminTeamPage() {
  const profile = await getProfile();
  const supabase = createClient();

  let members: Array<{
    id: string;
    email: string | null;
    full_name: string | null;
    role: string;
    created_at: string;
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
      .from("profiles")
      .select("id, email, full_name, role, created_at")
      .eq("organization_id", profile.organization_id)
      .order("created_at");
    members = data ?? [];
  }

  return (
    <PageShell
      title="Team"
      subtitle="Invite admins and view-only members to your organization"
      unreadAlerts={unreadAlerts}
      profileEmail={profile?.email}
    >
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Members</CardTitle>
          <CardDescription>
            Admins can manage sites, settings, and integrations. Members can
            view the dashboard, sites, reports, forms, and alerts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profile ? (
            <TeamPanel members={members} currentUserId={profile.id} />
          ) : null}
        </CardContent>
      </Card>
    </PageShell>
  );
}
