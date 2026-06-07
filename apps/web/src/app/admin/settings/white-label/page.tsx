import Link from "next/link";

import { WhiteLabelForm } from "@/components/admin/white-label-form";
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

export default async function WhiteLabelPage() {
  const profile = await getProfile();
  const org =
    profile?.organization_id
      ? await getOrganization(profile.organization_id)
      : null;

  return (
    <PageShell
      title="White-Label"
      subtitle="Replace default branding with your agency identity"
      profileEmail={profile?.email}
    >
      <Card className="border-border/80 shadow-sm">
        <CardHeader>
          <CardTitle>Portal branding</CardTitle>
          <CardDescription>
            When enabled, your brand name appears in the sidebar. Logo URL should
            be a public HTTPS image.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {org ? (
            <WhiteLabelForm
              initial={{
                white_label_enabled: org.white_label_enabled,
                brand_name: org.brand_name,
                brand_logo_url: org.brand_logo_url,
                support_email: org.support_email,
              }}
            />
          ) : null}
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        <Link href="/admin/settings" className="text-primary hover:underline">
          ← Back to settings
        </Link>
      </p>
    </PageShell>
  );
}
