import type { DateOrder } from "./vault";

/** A date "YYYY-MM-DD" written in the chosen order. */
export function formatDate(date: string, order: DateOrder): string {
  const [y, m, d] = date.split("-");
  if (order === "dmy") return `${d}.${m}.${y}`;
  if (order === "mdy") return `${m}/${d}/${y}`;
  return date;
}

function days(date: string): number {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

function plural(n: number, unit: string): string {
  return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
}

/** How long ago a date was, as a person says it. Whole days, then months of 30 days, then years of 12 months. */
export function age(date: string, today: string): string {
  const n = Math.max(0, days(today) - days(date));
  if (n === 0) return "today";
  if (n === 1) return "yesterday";
  if (n < 30) return plural(n, "day");
  const months = Math.floor(n / 30);
  if (months < 12) return plural(months, "month");
  return plural(Math.floor(months / 12), "year");
}
