export function firstDayOfMonth(date = new Date()): string {
  return new Date(date.getFullYear(), date.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
}

export function previousMonthPeriod(date = new Date()): string {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1)
    .toISOString()
    .slice(0, 10);
}

export function priorMonthPeriod(period: string): string {
  const d = new Date(period);
  return new Date(d.getFullYear(), d.getMonth() - 1, 1)
    .toISOString()
    .slice(0, 10);
}

export function periodRange(period: string): { start: string; end: string } {
  const start = new Date(period);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function formatReportPeriod(period: string): string {
  return new Date(period).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function isWithinAutoReportWindow(
  dayOfMonth: number,
  graceDays = 7
): boolean {
  const today = new Date().getDate();
  return today >= dayOfMonth && today <= dayOfMonth + graceDays - 1;
}
