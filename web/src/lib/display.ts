import type { DateOrder } from "./vault";

export const DATE_FORMATS: { id: DateOrder; example: string }[] = [
  { id: "dmy", example: "31.12.2026" },
  { id: "dmy-slash", example: "31/12/2026" },
  { id: "mdy", example: "12/31/2026" },
  { id: "ymd", example: "2026-12-31" },
  { id: "dmon", example: "31 Dec 2026" },
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** A date "YYYY-MM-DD" written in the chosen format. */
export function formatDate(date: string, order: DateOrder): string {
  const [y, m, d] = date.split("-");
  if (order === "dmy") return `${d}.${m}.${y}`;
  if (order === "dmy-slash") return `${d}/${m}/${y}`;
  if (order === "mdy") return `${m}/${d}/${y}`;
  if (order === "dmon") return `${d} ${MONTHS[Number(m) - 1] ?? m} ${y}`;
  return date;
}

/** The example date of a format, as Settings and messages show it. */
export function exampleOf(order: DateOrder): string {
  return DATE_FORMATS.find((f) => f.id === order)?.example ?? "2026-12-31";
}

/** Reads typed text in the chosen format into "YYYY-MM-DD", or null. Leading zeros are optional. */
export function parseDate(text: string, order: DateOrder): string | null {
  const t = text.trim();
  let y: string | undefined, m: string | undefined, d: string | undefined;
  let found: RegExpMatchArray | null;
  if (order === "ymd")
    [, y, m, d] = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/) ?? [];
  else if (order === "dmy")
    [, d, m, y] = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/) ?? [];
  else if (order === "dmy-slash")
    [, d, m, y] = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) ?? [];
  else if (order === "mdy")
    [, m, d, y] = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/) ?? [];
  else if (
    (found = t.match(
      /^(\d{1,2})[\s.\-/]+([A-Za-z]{3,}|\d{1,2})[\s.\-/]+(\d{4})$/,
    ))
  ) {
    [, d, m, y] = found;
    if (m && /^[A-Za-z]/.test(m)) {
      const at = MONTHS.findIndex((n) =>
        m!.toLowerCase().startsWith(n.toLowerCase()),
      );
      m = at < 0 ? undefined : String(at + 1);
    }
  }
  if (!y || !m || !d) return null;
  const [yy, mm, dd] = [Number(y), Number(m), Number(d)];
  const check = new Date(Date.UTC(yy, mm - 1, dd));
  if (
    check.getUTCFullYear() !== yy ||
    check.getUTCMonth() !== mm - 1 ||
    check.getUTCDate() !== dd
  )
    return null;
  return `${y}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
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
