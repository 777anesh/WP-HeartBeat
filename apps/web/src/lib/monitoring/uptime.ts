export type UptimeCheckResult = {
  up: boolean;
  statusCode: number | null;
  responseTimeMs: number;
  error: string | null;
};

export async function checkSiteUptime(url: string): Promise<UptimeCheckResult> {
  const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
  const start = Date.now();

  try {
    const response = await fetch(normalizedUrl, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: {
        "User-Agent": "WP-Client-Monitor-Uptime/1.0",
      },
    });

    return {
      up: response.ok,
      statusCode: response.status,
      responseTimeMs: Date.now() - start,
      error: response.ok ? null : `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      up: false,
      statusCode: null,
      responseTimeMs: Date.now() - start,
      error: error instanceof Error ? error.message : "Request failed",
    };
  }
}
