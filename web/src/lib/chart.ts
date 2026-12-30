import { assetsDebtsOn, netWorthOn, shownUnits, type Period } from "./period";
import { categoryColour, NOT_FILED_COLOUR } from "./balance";
import {
  categoryOf,
  inMain,
  type Dimension,
  type Holding,
  type Vault,
} from "./vault";

export const DEBT_FILL = "#f3f8f9";

export interface Band {
  key: string;
  name: string;
  kind: "asset" | "debt";
  /** The category's colour for assets; debts have their own. */
  colour: string;
}

export interface Point {
  date: string;
  /** Whole units as shown, by band key. Debts are negative. */
  values: Record<string, bigint>;
  net: bigint;
  /** A date on which the user recorded a value or archived a holding. */
  recorded: boolean;
}

export interface ChartData {
  /** Asset bands from the zero line up, then debt bands from the zero line down. */
  bands: Band[];
  points: Point[];
}

const NOT_FILED = "\u0000not-filed";
const ALL_ASSETS = "\u0000assets";
const OTHER_DEBTS = "\u0000other-debts";
export const MAX_DEBT_BANDS = 3;

function datesOf(
  vault: Vault,
  p: Period,
): { dates: string[]; recorded: Set<string> } {
  const recorded = new Set<string>();
  for (const h of vault.holdings) {
    for (const v of h.values) recorded.add(v.date);
    if (h.archived) recorded.add(h.archived);
  }
  const dates = new Set<string>([p.start, p.end]);
  for (const d of recorded) if (d > p.start && d < p.end) dates.add(d);
  return { dates: [...dates].sort(), recorded };
}

/** A holding's worth in scaled units on a date, or null without a value or rate. */
function worthOn(vault: Vault, h: Holding, date: string): bigint | null {
  if (h.archived && h.archived <= date) return null;
  const v = h.values.find((x) => x.date <= date);
  return v ? inMain(vault, h, v) : null;
}

/**
 * The chart of Over time: assets by category (or as one band) above zero,
 * each debt as a band below it (the three largest on the last date, the rest
 * combined) and the net worth, on the start, the end and every recorded date.
 */
export function chartData(
  vault: Vault,
  p: Period,
  split: Dimension | undefined,
): ChartData {
  const { dates, recorded } = datesOf(vault, p);
  const last = dates[dates.length - 1] ?? p.end;
  const assetKey = (h: Holding): string => {
    if (!split) return ALL_ASSETS;
    return categoryOf(h, split)?.id ?? NOT_FILED;
  };

  // Which bands exist, and how the debts rank on the last date.
  const assetKeys = new Set<string>();
  const debtNow = new Map<string, bigint>();
  for (const h of vault.holdings) {
    for (const d of dates) {
      const u = worthOn(vault, h, d);
      if (u === null || u === 0n) continue;
      if (u > 0n) assetKeys.add(assetKey(h));
      else if (!debtNow.has(h.id)) debtNow.set(h.id, 0n);
    }
    const now = worthOn(vault, h, last);
    if (now !== null && now < 0n) debtNow.set(h.id, now);
  }
  const ranked = [...debtNow.keys()].sort((a, b) => {
    const diff = (debtNow.get(a) ?? 0n) - (debtNow.get(b) ?? 0n);
    if (diff !== 0n) return diff < 0n ? -1 : 1;
    const na = vault.holdings.find((h) => h.id === a)?.name ?? "";
    const nb = vault.holdings.find((h) => h.id === b)?.name ?? "";
    return na.localeCompare(nb);
  });
  const own = new Set(
    ranked.length > MAX_DEBT_BANDS
      ? ranked.slice(0, MAX_DEBT_BANDS - 1)
      : ranked,
  );
  const debtKey = (h: Holding): string => (own.has(h.id) ? h.id : OTHER_DEBTS);

  const bands: Band[] = [];
  if (!split) {
    if (assetKeys.has(ALL_ASSETS))
      bands.push({
        key: ALL_ASSETS,
        name: "Assets",
        kind: "asset",
        colour: categoryColour(1),
      });
  } else {
    split.categories.forEach((c, i) => {
      if (assetKeys.has(c.id))
        bands.push({
          key: c.id,
          name: c.name,
          kind: "asset",
          colour: categoryColour(i),
        });
    });
    if (assetKeys.has(NOT_FILED))
      bands.push({
        key: NOT_FILED,
        name: "Not filed",
        kind: "asset",
        colour: NOT_FILED_COLOUR,
      });
  }
  for (const id of ranked) {
    if (!own.has(id)) continue;
    const name = vault.holdings.find((h) => h.id === id)?.name ?? "";
    bands.push({ key: id, name, kind: "debt", colour: DEBT_FILL });
  }
  if (ranked.length > own.size)
    bands.push({
      key: OTHER_DEBTS,
      name: "Other debts",
      kind: "debt",
      colour: DEBT_FILL,
    });

  const points = dates.map((date) => {
    const sums = new Map<string, bigint>();
    let net = 0n;
    for (const h of vault.holdings) {
      const u = worthOn(vault, h, date);
      if (u === null) continue;
      net += u;
      const key = u >= 0n ? assetKey(h) : debtKey(h);
      sums.set(key, (sums.get(key) ?? 0n) + u);
    }
    const values: Record<string, bigint> = {};
    for (const b of bands) values[b.key] = shownUnits(sums.get(b.key) ?? 0n);
    return {
      date,
      values,
      net: shownUnits(net),
      recorded: recorded.has(date) && date !== p.start && date !== p.end,
    };
  });
  return { bands, points };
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
