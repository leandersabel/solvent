import {
  categoryOf,
  inMain,
  lastValue,
  type Dimension,
  type Holding,
  type HoldingSort,
  type Vault,
} from "./vault";

/** Colours of the categories of a dimension, in order; "Not filed" has its own. */
export const CATEGORY_COLOURS = ["#0b3b47", "#2b6b7a", "#5fa3b0", "#a5d0d8"];
export const NOT_FILED_COLOUR = "#d9e3e6";

/** A stripe pattern that tells a repeated colour from its first use, or "none" for the first round. */
export function categoryPattern(index: number): string {
  const round = Math.floor(index / CATEGORY_COLOURS.length);
  if (round === 0) return "none";
  const width = 2 + round;
  return `repeating-linear-gradient(45deg, rgba(255,255,255,0.55) 0 ${width}px, transparent ${width}px ${width * 2}px)`;
}

export function categoryColour(index: number): string {
  return CATEGORY_COLOURS[index % CATEGORY_COLOURS.length] ?? NOT_FILED_COLOUR;
}

export interface Group {
  key: string;
  name: string | null;
  colour: string;
  pattern: string;
  total: bigint;
  holdings: Holding[];
}

/** A holding's worth in the main currency, or null without a value or a rate. */
export function worth(vault: Vault, h: Holding): bigint | null {
  const last = lastValue(h);
  return last ? inMain(vault, h, last) : null;
}

function isDebt(vault: Vault, h: Holding): boolean {
  const last = lastValue(h);
  if (!last) return false;
  const w = inMain(vault, h, last);
  return w === null ? last.value.trim().startsWith("-") : w < 0n;
}

function sum(vault: Vault, hs: Holding[]): bigint {
  return hs.reduce((acc, h) => acc + (worth(vault, h) ?? 0n), 0n);
}

export interface Sheet {
  assets: Holding[];
  debts: Holding[];
  assetsTotal: bigint;
  debtsTotal: bigint;
  net: bigint;
}

/**
 * Sorts holdings by the chosen sort. The own order is that of the vault's list.
 * Worth puts the largest amount first, so the biggest debt leads the debts, and holdings without a worth last.
 */
export function sortHoldings(
  vault: Vault,
  list: Holding[],
  sort: HoldingSort = vault.holdingSort,
): Holding[] {
  const own = (h: Holding) => vault.holdings.indexOf(h);
  if (sort === "name")
    return [...list].sort(
      (a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
        own(a) - own(b),
    );
  if (sort === "worth") {
    const size = (h: Holding) => {
      const w = worth(vault, h);
      return w === null ? null : w < 0n ? -w : w;
    };
    return [...list].sort((a, b) => {
      const x = size(a);
      const y = size(b);
      if (x === null || y === null)
        return x === y ? own(a) - own(b) : x === null ? 1 : -1;
      return x === y ? own(a) - own(b) : x > y ? -1 : 1;
    });
  }
  return [...list].sort((a, b) => own(a) - own(b));
}

/** Splits active holdings into assets and debts, sorted, with totals in the main currency. */
export function sheet(vault: Vault, active: Holding[]): Sheet {
  const sorted = sortHoldings(vault, active);
  const debts = sorted.filter((h) => isDebt(vault, h));
  const assets = sorted.filter((h) => !debts.includes(h));
  const assetsTotal = sum(vault, assets);
  const debtsTotal = sum(vault, debts);
  return {
    assets,
    debts,
    assetsTotal,
    debtsTotal,
    net: assetsTotal + debtsTotal,
  };
}

/** Groups assets by the categories of a dimension that hold any, with "Not filed" last. */
export function groupAssets(
  vault: Vault,
  assets: Holding[],
  d: Dimension,
): Group[] {
  const groups: Group[] = [];
  d.categories.forEach((c, i) => {
    const hs = assets.filter((h) => categoryOf(h, d)?.id === c.id);
    if (hs.length)
      groups.push({
        key: c.id,
        name: c.name,
        colour: categoryColour(i),
        pattern: categoryPattern(i),
        total: sum(vault, hs),
        holdings: hs,
      });
  });
  const rest = assets.filter((h) => !categoryOf(h, d));
  if (rest.length)
    groups.push({
      key: "",
      name: null,
      colour: NOT_FILED_COLOUR,
      pattern: "none",
      total: sum(vault, rest),
      holdings: rest,
    });
  return groups;
}

/** A category's share of all assets in whole percent, "<1%" below half a percent, or null without assets. */
export function shareLabel(total: bigint, assetsTotal: bigint): string | null {
  if (assetsTotal <= 0n) return null;
  const pct = (total * 200n + assetsTotal) / (assetsTotal * 2n);
  return pct === 0n && total > 0n ? "<1%" : `${pct}%`;
}
