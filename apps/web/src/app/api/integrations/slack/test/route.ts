import { NextResponse } from "next/server";

import { sendSlackTest } from "@/lib/alerts/slack";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const profile = await getProfile();

  if (!profile || profile.role !== "admin" || !profile.organization_id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { webhook_url?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  let webhookUrl = body.webhook_url?.trim();

  if (!webhookUrl) {
    const supabase = createClient();
    const { data } = await supabase
      .from("organizations")
      .select("slack_webhook_url")
      .eq("id", profile.organization_id)
      .single();
    webhookUrl = data?.slack_webhook_url ?? "";
  }

  if (!webhookUrl?.startsWith("https://hooks.slack.com/")) {
    return NextResponse.json(
      { error: "A valid Slack incoming webhook URL is required" },
      { status: 400 }
    );
  }

  try {
    await sendSlackTest(webhookUrl);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Slack test failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
