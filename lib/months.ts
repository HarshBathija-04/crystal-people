/** This month and the five before it, newest first, as "YYYY-MM-01" in India time. */
export function months(now = new Date()): string[] {
  const [y, m] = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).split("-").map(Number);
  return Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 10));
}

export const monthName = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
