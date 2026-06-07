import type {
  PageSpeedCategoryScores,
  PageSpeedReport,
  PageSpeedResult,
  PageSpeedStrategy,
} from "@/lib/pagespeed/types";

const PSI_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

const CORE_WEB_VITAL_IDS = [
  "largest-contentful-paint",
  "cumulative-layout-shift",
  "interaction-to-next-paint",
  "first-contentful-paint",
  "total-blocking-time",
  "speed-index",
];

function getApiKey() {
  const apiKey = process.env.PAGESPEED_API_KEY;
  if (!apiKey) {
    throw new Error("PAGESPEED_API_KEY is not configured.");
  }
  return apiKey;
}

function extractScores(
  categories: Record<string, { score?: number | null }> | undefined
): PageSpeedCategoryScores {
  return {
    performance: categories?.performance?.score != null
      ? Math.round(categories.performance.score * 100)
      : null,
    accessibility: categories?.accessibility?.score != null
      ? Math.round(categories.accessibility.score * 100)
      : null,
    bestPractices: categories?.["best-practices"]?.score != null
      ? Math.round(categories["best-practices"].score * 100)
      : null,
    seo: categories?.seo?.score != null
      ? Math.round(categories.seo.score * 100)
      : null,
  };
}

function parsePageSpeedResponse(
  data: Record<string, unknown>,
  strategy: PageSpeedStrategy
): PageSpeedResult {
  const lighthouse = data.lighthouseResult as Record<string, unknown> | undefined;
  const audits = (lighthouse?.audits ?? {}) as Record<
    string,
    {
      id?: string;
      title?: string;
      description?: string;
      score?: number | null;
      displayValue?: string;
      scoreDisplayMode?: string;
    }
  >;
  const categories = lighthouse?.categories as
    | Record<string, { score?: number | null }>
    | undefined;

  const coreWebVitals = CORE_WEB_VITAL_IDS.map((id) => {
    const audit = audits[id];
    if (!audit) {
      return null;
    }

    let category: PageSpeedResult["coreWebVitals"][number]["category"] = "UNKNOWN";
    if (audit.score != null) {
      if (audit.score >= 0.9) category = "FAST";
      else if (audit.score >= 0.5) category = "AVERAGE";
      else category = "SLOW";
    }

    return {
      id,
      title: audit.title ?? id,
      score: audit.score != null ? Math.round(audit.score * 100) : null,
      displayValue: audit.displayValue ?? null,
      category,
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  const opportunities = Object.values(audits)
    .filter(
      (audit) =>
        audit.scoreDisplayMode === "numeric" &&
        audit.score != null &&
        audit.score < 0.9 &&
        audit.id &&
        !CORE_WEB_VITAL_IDS.includes(audit.id)
    )
    .slice(0, 5)
    .map((audit) => ({
      id: audit.id!,
      title: audit.title ?? audit.id!,
      description: audit.description ?? "",
      displayValue: audit.displayValue ?? null,
    }));

  return {
    strategy,
    fetchedAt: new Date().toISOString(),
    finalUrl: (lighthouse?.finalUrl as string) ?? (data.id as string) ?? "",
    scores: extractScores(categories),
    coreWebVitals,
    opportunities,
  };
}

async function runPageSpeed(
  url: string,
  strategy: PageSpeedStrategy
): Promise<PageSpeedResult> {
  const params = new URLSearchParams({
    url,
    strategy,
    key: getApiKey(),
    category: "performance",
  });
  params.append("category", "accessibility");
  params.append("category", "best-practices");
  params.append("category", "seo");

  const response = await fetch(`${PSI_ENDPOINT}?${params.toString()}`, {
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`PageSpeed API error (${response.status}): ${body.slice(0, 200)}`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  return parsePageSpeedResponse(data, strategy);
}

export async function fetchPageSpeedReport(url: string): Promise<PageSpeedReport> {
  const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;

  const [mobile, desktop] = await Promise.all([
    runPageSpeed(normalizedUrl, "mobile"),
    runPageSpeed(normalizedUrl, "desktop"),
  ]);

  return {
    url: normalizedUrl,
    mobile,
    desktop,
  };
}
