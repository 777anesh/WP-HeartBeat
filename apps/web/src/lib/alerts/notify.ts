import { notifySlackIfEnabled } from "@/lib/alerts/org-slack";
import { sendEmail } from "@/lib/email/smtp";
import { createAdminClient } from "@/lib/supabase/admin";

export type AlertType =
  | "uptime_down"
  | "uptime_recovered"
  | "performance_degraded"
  | "form_down"
  | "form_recovered"
  | "monthly_report_ready";

export type NotifyAdminsInput = {
  organizationId: string;
  siteId: string;
  siteName: string;
  siteUrl: string;
  type: AlertType;
  title: string;
  body: string;
};

async function orgEmailEnabled(organizationId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("organizations")
    .select("alert_email_enabled")
    .eq("id", organizationId)
    .single();
  return data?.alert_email_enabled !== false;
}

export async function notifyOrgAdmins(input: NotifyAdminsInput) {
  const admin = createAdminClient();

  const [{ data: members, error }, emailEnabled] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("organization_id", input.organizationId),
    orgEmailEnabled(input.organizationId),
  ]);

  if (error || !members?.length) {
    return { notified: 0, emailsSent: 0 };
  }

  let emailsSent = 0;

  for (const member of members) {
    await admin.from("notifications").insert({
      profile_id: member.id,
      site_id: input.siteId,
      channel: "in_app",
      type: input.type,
      title: input.title,
      body: input.body,
    });

    if (emailEnabled && member.role === "admin" && member.email) {
      try {
        await sendEmail({
          to: member.email,
          subject: `[WP Client Monitor] ${input.title}`,
          html: `
            <p><strong>${input.siteName}</strong> (${input.siteUrl})</p>
            <p>${input.body}</p>
            <p style="color:#64748b;font-size:12px;">WP Client Monitor alert</p>
          `,
          text: `${input.siteName} (${input.siteUrl})\n\n${input.body}`,
        });
        emailsSent += 1;
      } catch {
        // In-app notification still delivered; email failure is non-fatal.
      }
    }
  }

  await notifySlackIfEnabled(input.organizationId, {
    title: input.title,
    body: input.body,
    siteName: input.siteName,
    siteUrl: input.siteUrl,
    alertType: input.type,
  });

  return { notified: members.length, emailsSent };
}

export async function notifyMonthlyReportReady(input: {
  organizationId: string;
  periodLabel: string;
  generatedCount: number;
  failedCount: number;
  portalUrl: string;
}) {
  const title = `Monthly reports ready — ${input.periodLabel}`;
  const body = `${input.generatedCount} report(s) generated${
    input.failedCount > 0 ? `, ${input.failedCount} failed` : ""
  }. View and download PDFs in the portal.`;

  const admin = createAdminClient();
  const [{ data: members }, emailEnabled] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, role")
      .eq("organization_id", input.organizationId),
    orgEmailEnabled(input.organizationId),
  ]);

  if (!members?.length) {
    return { notified: 0, emailsSent: 0 };
  }

  let emailsSent = 0;

  for (const member of members) {
    await admin.from("notifications").insert({
      profile_id: member.id,
      site_id: null,
      channel: "in_app",
      type: "monthly_report_ready",
      title,
      body,
    });

    if (emailEnabled && member.role === "admin" && member.email) {
      try {
        await sendEmail({
          to: member.email,
          subject: `[WP Client Monitor] ${title}`,
          html: `
            <p>Your automatic monthly reports for <strong>${input.periodLabel}</strong> are ready.</p>
            <p>${input.generatedCount} PDF(s) generated${
              input.failedCount > 0
                ? ` · ${input.failedCount} site(s) failed`
                : ""
            }.</p>
            <p><a href="${input.portalUrl}">View reports in portal</a></p>
          `,
          text: `${title}\n\n${body}\n\n${input.portalUrl}`,
        });
        emailsSent += 1;
      } catch {
        // Non-fatal
      }
    }
  }

  await notifySlackIfEnabled(input.organizationId, {
    title,
    body,
    alertType: "monthly_report_ready",
  });

  return { notified: members.length, emailsSent };
}
