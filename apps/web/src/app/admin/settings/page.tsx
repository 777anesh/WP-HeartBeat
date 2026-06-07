import Link from "next/link";

import { OrgSettingsForm } from "@/components/admin/org-settings-form";
import { PageShell } from "@/components/portal/page-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getProfile } from "@/lib/auth";
import { getOrganization } from "@/lib/org";

export default async function AdminSettingsPage() {
  const profile = await getProfile();
  const org =
    profile?.organization_id
      ? await getOrganization(profile.organization_id)
      : null;

  return (
    <PageShell
      title="Settings"
      subtitle="Organization preferences and alert defaults"
      profileEmail={profile?.email}
    >
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>
            Organization name, timezone, plan label, and site limits.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {org ? (
            <OrgSettingsForm
              initial={{
                name: org.name,
                timezone: org.timezone,
                plan_name: org.plan_name,
                site_limit: org.site_limit,
                alert_email_enabled: org.alert_email_enabled,
                status_page_enabled: org.status_page_enabled,
                slug: org.slug,
              }}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Organization not found.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle>Integrations</CardTitle>
            <CardDescription>Slack webhooks and third-party connections.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/settings/integrations" className="text-sm text-primary hover:underline">
              Manage integrations →
            </Link>
          </CardContent>
        </Card>
        <Card className="border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle>White-Label</CardTitle>
            <CardDescription>Custom brand name and logo in the portal.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/settings/white-label" className="text-sm text-primary hover:underline">
              White-label settings →
            </Link>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}
