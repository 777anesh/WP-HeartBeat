export type FormCheckResult = {
  ok: boolean;
  statusCode: number | null;
  error: string | null;
};

const CF7_MARKERS = ["wpcf7", "contact-form-7"];
const WPFORMS_MARKERS = ["wpforms-form", "wpforms-container"];

export async function checkFormPage(
  pageUrl: string,
  pluginType: string,
  externalId: string
): Promise<FormCheckResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(pageUrl, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent": "WP-Client-Monitor/1.0 (form-check)",
        Accept: "text/html",
      },
      redirect: "follow",
    });

    const statusCode = response.status;

    if (!response.ok) {
      return {
        ok: false,
        statusCode,
        error: `Page returned HTTP ${statusCode}`,
      };
    }

    const html = (await response.text()).toLowerCase();
    const markers =
      pluginType === "wpforms" ? WPFORMS_MARKERS : CF7_MARKERS;
    const hasMarker = markers.some((marker) => html.includes(marker));
    const hasId = html.includes(externalId.toLowerCase());

    if (!hasMarker) {
      return {
        ok: false,
        statusCode,
        error: "Form markup not found on page",
      };
    }

    if (!hasId && pluginType === "cf7") {
      return {
        ok: false,
        statusCode,
        error: `CF7 form ${externalId} not found on page`,
      };
    }

    return { ok: true, statusCode, error: null };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Form page check failed";
    return { ok: false, statusCode: null, error: message };
  } finally {
    clearTimeout(timeout);
  }
}
