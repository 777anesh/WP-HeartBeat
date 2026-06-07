export type PageSpeedStrategy = "mobile" | "desktop";

export type CoreWebVitalMetric = {
  id: string;
  title: string;
  score: number | null;
  displayValue: string | null;
  category: "FAST" | "AVERAGE" | "SLOW" | "UNKNOWN" | null;
};

export type PageSpeedCategoryScores = {
  performance: number | null;
  accessibility: number | null;
  bestPractices: number | null;
  seo: number | null;
};

export type PageSpeedResult = {
  strategy: PageSpeedStrategy;
  fetchedAt: string;
  finalUrl: string;
  scores: PageSpeedCategoryScores;
  coreWebVitals: CoreWebVitalMetric[];
  opportunities: Array<{
    id: string;
    title: string;
    description: string;
    displayValue: string | null;
  }>;
};

export type PageSpeedReport = {
  url: string;
  mobile: PageSpeedResult;
  desktop: PageSpeedResult;
};
