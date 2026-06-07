"use client";

import { PortalHeader } from "@/components/portal/portal-header";
import { useOrg } from "@/components/portal/org-context";

type PageShellProps = {
  title: string;
  subtitle?: string;
  unreadAlerts?: number;
  profileEmail?: string | null;
  supportEmail?: string | null;
  children: React.ReactNode;
};

export function PageShell({
  title,
  subtitle,
  unreadAlerts,
  profileEmail,
  supportEmail: supportEmailProp,
  children,
}: PageShellProps) {
  const { supportEmail: supportEmailCtx } = useOrg();

  return (
    <div className="flex min-h-screen flex-col">
      <PortalHeader
        title={title}
        subtitle={subtitle}
        unreadAlerts={unreadAlerts}
        profileEmail={profileEmail}
        supportEmail={supportEmailProp ?? supportEmailCtx}
      />
      <div className="flex-1 space-y-6 p-6">{children}</div>
    </div>
  );
}
