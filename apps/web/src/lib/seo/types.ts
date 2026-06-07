export type SeoCheckStatus = "pass" | "warn" | "fail";

export type SeoCheck = {
  id: string;
  label: string;
  status: SeoCheckStatus;
  detail: string;
};

export type SeoAuditResult = {
  url: string;
  fetchedAt: string;
  score: number;
  checks: SeoCheck[];
  meta: {
    title: string | null;
    description: string | null;
    canonical: string | null;
    h1Count: number;
    imageCount: number;
    imagesMissingAlt: number;
    internalLinks: number;
    externalLinks: number;
    hasOgTitle: boolean;
    hasOgDescription: boolean;
    hasRobotsMeta: boolean;
    isHttps: boolean;
  };
};
