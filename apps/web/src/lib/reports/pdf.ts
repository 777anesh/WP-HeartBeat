import PDFDocument from "pdfkit";

import type { MonthlyReportPayload } from "@/lib/reports/types";

function addSectionTitle(doc: PDFKit.PDFDocument, title: string) {
  doc.moveDown(0.5).fontSize(13).fillColor("#1d4ed8").text(title);
  doc.fillColor("#1e293b").fontSize(10).moveDown(0.3);
}

function addBullet(doc: PDFKit.PDFDocument, text: string) {
  doc.text(`• ${text}`, { indent: 12 });
}

export async function buildReportPdf(data: MonthlyReportPayload): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(22).fillColor("#0f172a").text("Monthly Site Report");
    doc.fontSize(11).fillColor("#64748b");
    doc.text(data.siteName);
    doc.text(data.siteUrl);
    doc.text(`${data.organizationName} · ${data.reportPeriod}`);
    doc.moveDown().strokeColor("#2563eb").lineWidth(2).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();

    addSectionTitle(doc, "Monthly Summary");
    if (data.summary.executiveSummary) {
      doc.text(data.summary.executiveSummary, { align: "justify" });
      doc.moveDown(0.3);
    }
    doc.text(
      `Avg Performance: ${data.summary.performanceScore ?? "—"}/100    SEO Score: ${data.summary.seoScore}/100`
    );
    doc.text(
      `Mobile: ${data.summary.mobilePerformance ?? "—"}/100    Desktop: ${data.summary.desktopPerformance ?? "—"}/100`
    );

    if (data.summary.whatChanged?.length) {
      addSectionTitle(doc, "What Changed");
      data.summary.whatChanged.forEach((item) => addBullet(doc, item));
    }

    if (data.summary.priorities?.length) {
      addSectionTitle(doc, "Top Priorities");
      data.summary.priorities.forEach((item, index) =>
        addBullet(doc, `${index + 1}. ${item}`)
      );
    }

    addSectionTitle(doc, "Highlights");
    data.summary.highlights.forEach((item) => addBullet(doc, item));

    addSectionTitle(doc, "PageSpeed Insights — Mobile");
    doc.text(`Performance: ${data.pagespeed.mobile.scores.performance ?? "—"}/100`);
    doc.text(`Accessibility: ${data.pagespeed.mobile.scores.accessibility ?? "—"}/100`);
    doc.text(`Best Practices: ${data.pagespeed.mobile.scores.bestPractices ?? "—"}/100`);
    doc.text(`SEO (Lighthouse): ${data.pagespeed.mobile.scores.seo ?? "—"}/100`);

    addSectionTitle(doc, "PageSpeed Insights — Desktop");
    doc.text(`Performance: ${data.pagespeed.desktop.scores.performance ?? "—"}/100`);
    doc.text(`Accessibility: ${data.pagespeed.desktop.scores.accessibility ?? "—"}/100`);
    doc.text(`Best Practices: ${data.pagespeed.desktop.scores.bestPractices ?? "—"}/100`);
    doc.text(`SEO (Lighthouse): ${data.pagespeed.desktop.scores.seo ?? "—"}/100`);

    addSectionTitle(doc, "On-Page SEO Audit");
    data.seo.checks.forEach((check) => {
      doc.text(`${check.status.toUpperCase()} — ${check.label}: ${check.detail}`);
    });

    addSectionTitle(doc, "Recommendations");
    data.summary.recommendations.forEach((item) => addBullet(doc, item));

    doc.moveDown(2).fontSize(8).fillColor("#94a3b8").text(
      `Generated ${data.generatedAt} · WP Client Monitor`,
      { align: "center" }
    );

    doc.end();
  });
}
