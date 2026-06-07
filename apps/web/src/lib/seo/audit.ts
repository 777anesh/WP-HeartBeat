import * as cheerio from "cheerio";

import type { SeoAuditResult, SeoCheck } from "@/lib/seo/types";

function addCheck(
  checks: SeoCheck[],
  id: string,
  label: string,
  status: SeoCheck["status"],
  detail: string
) {
  checks.push({ id, label, status, detail });
}

function scoreFromChecks(checks: SeoCheck[]): number {
  if (checks.length === 0) return 0;
  const points = checks.reduce((sum, check) => {
    if (check.status === "pass") return sum + 1;
    if (check.status === "warn") return sum + 0.5;
    return sum;
  }, 0);
  return Math.round((points / checks.length) * 100);
}

export async function runSeoAudit(url: string): Promise<SeoAuditResult> {
  const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
  const checks: SeoCheck[] = [];

  const response = await fetch(normalizedUrl, {
    headers: {
      "User-Agent": "WP-Client-Monitor/1.0 (+https://wpops.net)",
      Accept: "text/html",
    },
    redirect: "follow",
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch site for SEO audit (${response.status})`);
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  const title = $("title").first().text().trim() || null;
  const description =
    $('meta[name="description"]').attr("content")?.trim() || null;
  const canonical = $('link[rel="canonical"]').attr("href")?.trim() || null;
  const h1Count = $("h1").length;
  const images = $("img");
  const imageCount = images.length;
  const imagesMissingAlt = images.filter((_, el) => !$(el).attr("alt")?.trim()).length;
  const links = $("a[href]");
  let internalLinks = 0;
  let externalLinks = 0;
  const pageHost = new URL(normalizedUrl).hostname;

  links.each((_, el) => {
    const href = $(el).attr("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return;
    }
    try {
      const linkUrl = new URL(href, normalizedUrl);
      if (linkUrl.hostname === pageHost) internalLinks += 1;
      else externalLinks += 1;
    } catch {
      internalLinks += 1;
    }
  });

  const hasOgTitle = Boolean($('meta[property="og:title"]').attr("content"));
  const hasOgDescription = Boolean($('meta[property="og:description"]').attr("content"));
  const hasRobotsMeta = Boolean($('meta[name="robots"]').attr("content"));
  const isHttps = normalizedUrl.startsWith("https://");

  if (title && title.length >= 10 && title.length <= 60) {
    addCheck(checks, "title", "Title tag", "pass", `Title is ${title.length} characters.`);
  } else if (title) {
    addCheck(
      checks,
      "title",
      "Title tag",
      "warn",
      title
        ? `Title is ${title.length} characters (ideal: 10–60).`
        : "Title is missing."
    );
  } else {
    addCheck(checks, "title", "Title tag", "fail", "No title tag found.");
  }

  if (description && description.length >= 50 && description.length <= 160) {
    addCheck(checks, "description", "Meta description", "pass", `${description.length} characters.`);
  } else if (description) {
    addCheck(
      checks,
      "description",
      "Meta description",
      "warn",
      `Description is ${description.length} characters (ideal: 50–160).`
    );
  } else {
    addCheck(checks, "description", "Meta description", "fail", "Meta description is missing.");
  }

  if (h1Count === 1) {
    addCheck(checks, "h1", "H1 heading", "pass", "Exactly one H1 found.");
  } else if (h1Count === 0) {
    addCheck(checks, "h1", "H1 heading", "fail", "No H1 heading found.");
  } else {
    addCheck(checks, "h1", "H1 heading", "warn", `${h1Count} H1 headings found (ideal: 1).`);
  }

  if (canonical) {
    addCheck(checks, "canonical", "Canonical URL", "pass", canonical);
  } else {
    addCheck(checks, "canonical", "Canonical URL", "warn", "No canonical link tag.");
  }

  if (isHttps) {
    addCheck(checks, "https", "HTTPS", "pass", "Site uses HTTPS.");
  } else {
    addCheck(checks, "https", "HTTPS", "fail", "Site is not served over HTTPS.");
  }

  if (imageCount === 0 || imagesMissingAlt === 0) {
    addCheck(
      checks,
      "alt",
      "Image alt text",
      "pass",
      imageCount === 0 ? "No images on page." : "All images have alt text."
    );
  } else {
    addCheck(
      checks,
      "alt",
      "Image alt text",
      "warn",
      `${imagesMissingAlt} of ${imageCount} images missing alt text.`
    );
  }

  if (hasOgTitle && hasOgDescription) {
    addCheck(checks, "og", "Open Graph tags", "pass", "og:title and og:description present.");
  } else {
    addCheck(
      checks,
      "og",
      "Open Graph tags",
      "warn",
      "Missing Open Graph title or description."
    );
  }

  if (hasRobotsMeta) {
    addCheck(checks, "robots", "Robots meta", "pass", $('meta[name="robots"]').attr("content") ?? "");
  } else {
    addCheck(checks, "robots", "Robots meta", "warn", "No robots meta tag (defaults to indexable).");
  }

  return {
    url: normalizedUrl,
    fetchedAt: new Date().toISOString(),
    score: scoreFromChecks(checks),
    checks,
    meta: {
      title,
      description,
      canonical,
      h1Count,
      imageCount,
      imagesMissingAlt,
      internalLinks,
      externalLinks,
      hasOgTitle,
      hasOgDescription,
      hasRobotsMeta,
      isHttps,
    },
  };
}
