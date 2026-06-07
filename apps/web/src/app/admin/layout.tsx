import { OrgProvider } from "@/components/portal/org-context";
import { Sidebar } from "@/components/portal/sidebar";
import { getProfile } from "@/lib/auth";
import { displayBrandName, getOrganization } from "@/lib/org";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();
  const supabase = createClient();

  let unreadAlerts = 0;
  let siteCount = 0;
  let org = null;

  if (profile) {
    const [{ count: alerts }, sitesQuery, orgData] = await Promise.all([
      supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("profile_id", profile.id)
        .is("read_at", null),
      profile.organization_id
        ? supabase
            .from("sites")
            .select("*", { count: "exact", head: true })
            .eq("organization_id", profile.organization_id)
        : Promise.resolve({ count: 0 }),
      profile.organization_id
        ? getOrganization(profile.organization_id)
        : Promise.resolve(null),
    ]);
    unreadAlerts = alerts ?? 0;
    siteCount = sitesQuery.count ?? 0;
    org = orgData;
  }

  return (
    <OrgProvider
      supportEmail={org?.support_email ?? null}
      isAdmin={profile?.role === "admin"}
    >
      <div className="flex min-h-screen bg-background">
        <Sidebar
          profileEmail={profile?.email ?? null}
          profileName={profile?.full_name ?? null}
          unreadAlerts={unreadAlerts}
          siteCount={siteCount}
          siteLimit={org?.site_limit ?? 30}
          planName={org?.plan_name ?? "Agency Plan"}
          brandName={displayBrandName(org)}
          brandLogoUrl={
            org?.white_label_enabled && org.brand_logo_url
              ? org.brand_logo_url
              : null
          }
          isAdmin={profile?.role === "admin"}
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </OrgProvider>
  );
}
