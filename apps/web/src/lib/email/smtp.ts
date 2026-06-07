/**
 * SMTP email helper (v1 alerts: email + in-app only).
 * Uses Hostinger or any SMTP provider configured via env vars.
 * Phase 2 will call this for uptime/performance alerts.
 */

export type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export function getSmtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? "465");
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM;

  if (!host || !user || !pass || !from) {
    return null;
  }

  return { host, port, user, pass, from };
}

export async function sendEmail(input: SendEmailInput): Promise<void> {
  const config = getSmtpConfig();

  if (!config) {
    throw new Error("SMTP is not configured. Set SMTP_* environment variables.");
  }

  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  await transport.sendMail({
    from: config.from,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });
}
