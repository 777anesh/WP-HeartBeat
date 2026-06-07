import { createAdminClient } from "@/lib/supabase/admin";

export async function verifyPluginRequest(
  siteId: string,
  pluginSecret: string
) {
  if (!siteId || !pluginSecret) {
    return null;
  }

  const admin = createAdminClient();
  const { data: site, error } = await admin
    .from("sites")
    .select("id, name, url, organization_id, plugin_secret, status")
    .eq("id", siteId)
    .single();

  if (error || !site || site.plugin_secret !== pluginSecret) {
    return null;
  }

  return site;
}
