import type { SiteDisplayStatus } from "@/lib/dashboard/types";

const PLUGIN_STALE_MS = 30 * 60 * 1000;
const DEGRADED_SCORE_THRESHOLD = 70;

export function isPluginConnected(lastSeen: string | null): boolean {
  if (!lastSeen) return false;
  return Date.now() - new Date(lastSeen).getTime() < PLUGIN_STALE_MS;
}

export function getDisplayStatus(site: {
  uptime_status: string;
  plugin_last_seen_at: string | null;
  last_performance_score: number | null;
}): SiteDisplayStatus {
  if (!isPluginConnected(site.plugin_last_seen_at)) {
    return "disconnected";
  }
  if (site.uptime_status === "down") {
    return "down";
  }
  if (
    site.last_performance_score != null &&
    site.last_performance_score < DEGRADED_SCORE_THRESHOLD
  ) {
    return "degraded";
  }
  if (site.uptime_status === "up") {
    return "up";
  }
  return "disconnected";
}
