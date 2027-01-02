import { DECIMALS, formatUnits } from "./money";
import { inMain, type Holding, type Vault } from "./vault";

export type PeriodKind = "12m" | "5y" | "all" | "custom";

export interface Period {
  start: string;
  end: string;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** A date "YYYY-MM-DD" shifted back by whole calendar months. */
export function monthsBack(date: string, months: number): string {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const x = new Date(y, m - 1, d);
  x.setMonth(x.getMonth() - months);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

/** The date of the first value ever recorded, if any. */
export function firstDate(vault: Vault): string | undefined {
  let first: string | undefined;
  for (const h of vault.holdings)
    for (const v of h.values)
      if (first === undefined || v.date < first) first = v.date;
  return first;
}

/** The dates a period covers. A start before the first value moves to it. */
export function periodDates(
  vault: Vault,
  kind: PeriodKind,
  today: string,
  from: string,
  to: string,
): Period {
  const first = firstDate(vault);
  let start = from;
  let end = to;
  if (kind === "12m") [start, end] = [monthsBack(today, 12), today];
  else if (kind === "5y") [start, end] = [monthsBack(today, 60), today];
  else if (kind === "all") [start, end] = [first ?? today, today];
  if (first !== undefined && start < first) start = first;
  if (end < start) end = start;
  return { start, end };
}

/** The net worth on a date in scaled units: each holding with its latest value on or before it. */
export function netWorthOn(
  vault: Vault,
  date: string,
  only: (h: Holding) => boolean = () => true,
): bigint {
  let net = 0n;
  for (const h of vault.holdings) {
    if (!only(h)) continue;
    if (h.archived && h.archived <= date) continue;
    const v = h.values.find((x) => x.date <= date);
    const u = v ? inMain(vault, h, v) : null;
    if (u !== null) net += u;
  }
  return net;
}

/** Whole units as shown, half away from zero. */
export function shownUnits(units: bigint): bigint {
  return BigInt(formatUnits(units));
}

/** The change as computed from the figures as shown, in scaled units. */
export function changeOver(vault: Vault, p: Period): bigint {
  const whole =
    shownUnits(netWorthOn(vault, p.end)) -
    shownUnits(netWorthOn(vault, p.start));
  return whole * 10n ** BigInt(DECIMALS);
}

/** The change in percent of the net worth at the start, as shown, with one decimal. Null when that is zero or negative. */
export function changePercent(vault: Vault, p: Period): string | null {
  const start = shownUnits(netWorthOn(vault, p.start));
  if (start <= 0n) return null;
  const diff = shownUnits(netWorthOn(vault, p.end)) - start;
  const abs = diff < 0n ? -diff : diff;
  // tenths of a percent, half away from zero
  const tenths = (abs * 2000n + start) / (2n * start);
  const sign = diff < 0n ? "-" : "+";
  return `${sign}${tenths / 10n}.${tenths % 10n}%`;
}

/** Assets and debts on a date in scaled units, by the sign of each holding's value. Debts are positive. */
export function assetsDebtsOn(
  vault: Vault,
  date: string,
): { assets: bigint; debts: bigint } {
  let assets = 0n;
  let debts = 0n;
  for (const h of vault.holdings) {
    if (h.archived && h.archived <= date) continue;
    const v = h.values.find((x) => x.date <= date);
    const u = v ? inMain(vault, h, v) : null;
    if (u === null) continue;
    if (u >= 0n) assets += u;
    else debts -= u;
  }
  return { assets, debts };
}
