import { assetsDebtsOn, netWorthOn, shownUnits, type Period } from "./period";
import { categoryOf, type Dimension, type Vault } from "./vault";

export interface Part {
  key: string;
  name: string;
}

export interface Point {
  date: string;
  /** Whole units as shown, by part key. */
  values: Record<string, bigint>;
  /** A date on which the user recorded a value or archived a holding. */
  recorded: boolean;
}

export interface ChartData {
  parts: Part[];
  points: Point[];
}

const NOT_FILED = "\u0000not-filed";
const WHOLE = "\u0000net-worth";

/** The parts of the chart: the net worth, or a part per category in use plus the holdings not filed. */
export function chartParts(vault: Vault, split: Dimension | undefined): Part[] {
  if (!split) return [{ key: WHOLE, name: "Net worth" }];
  const used = new Set<string>();
  let unfiled = false;
  for (const h of vault.holdings) {
    const c = categoryOf(h, split);
    if (c) used.add(c.id);
    else unfiled = true;
  }
  const parts = split.categories
    .filter((c) => used.has(c.id))
    .map((c) => ({ key: c.id, name: c.name }));
  if (unfiled) parts.push({ key: NOT_FILED, name: "Not filed" });
  return parts;
}

/** The points of the chart: the start, the end and every recorded date between, with each part's net worth as shown. */
export function chartData(
  vault: Vault,
  p: Period,
  split: Dimension | undefined,
): ChartData {
  const recorded = new Set<string>();
  for (const h of vault.holdings) {
    for (const v of h.values) recorded.add(v.date);
    if (h.archived) recorded.add(h.archived);
  }
  const dates = new Set<string>([p.start, p.end]);
  for (const d of recorded) if (d > p.start && d < p.end) dates.add(d);
  const parts = chartParts(vault, split);
  const points = [...dates].sort().map((date) => {
    const values: Record<string, bigint> = {};
    for (const part of parts) {
      values[part.key] = shownUnits(
        netWorthOn(vault, date, (h) => {
          if (!split) return true;
          const c = categoryOf(h, split);
          return part.key === NOT_FILED ? !c : c?.id === part.key;
        }),
      );
    }
    return { date, values, recorded: date !== p.start && date !== p.end };
  });
  return { parts, points };
}

/** Whether there is anything to chart. */
export function hasValues(vault: Vault): boolean {
  return vault.holdings.some((h) => h.values.length > 0);
}

export interface OverviewPoint {
  date: string;
  /** Whole units as shown. Debts are negative. */
  assets: bigint;
  debts: bigint;
  net: bigint;
  /** A date on which the user recorded a value or archived a holding. */
  recorded: boolean;
}

/** The points of the chart on Overview: the start, the end and every recorded date between. */
export function overviewData(vault: Vault, p: Period): OverviewPoint[] {
  const recorded = new Set<string>();
  for (const h of vault.holdings) {
    for (const v of h.values) recorded.add(v.date);
    if (h.archived) recorded.add(h.archived);
  }
  const dates = new Set<string>([p.start, p.end]);
  for (const d of recorded) if (d > p.start && d < p.end) dates.add(d);
  return [...dates].sort().map((date) => {
    const { assets, debts } = assetsDebtsOn(vault, date);
    return {
      date,
      assets: shownUnits(assets),
      debts: -shownUnits(debts),
      net: shownUnits(netWorthOn(vault, date)),
      recorded: recorded.has(date),
    };
  });
}
