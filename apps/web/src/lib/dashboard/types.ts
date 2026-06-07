export type SiteDisplayStatus = "up" | "down" | "degraded" | "disconnected";

export type DashboardSite = {
  id: string;
  name: string;
  url: string;
  rawStatus?: string;
  clientId?: string | null;
  displayStatus: SiteDisplayStatus;
  uptimePercent7d: number | null;
  uptimeTrend: number[];
  responseTimeMs: number | null;
  performanceScore: number | null;
  lastCheckAt: string | null;
  alertCount: number;
};

export type DashboardStats = {
  overallUptime: number | null;
  uptimeTrend: number[];
  sitesUp: number;
  sitesDown: number;
  sitesDegraded: number;
  sitesDisconnected: number;
  totalSites: number;
  avgPerformance: number | null;
  reportsThisMonth: number;
};

export type DashboardData = {
  stats: DashboardStats;
  sites: DashboardSite[];
  unreadAlerts: number;
  organizationName: string;
};
