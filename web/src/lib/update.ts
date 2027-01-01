import { parseRate, parseValue } from "./money";
import { netWorthOn } from "./period";
import { recordingBefore, shownChange } from "./recordings";
import { unitOf, type Holding, type Rate, type Vault } from "./vault";

export interface Resulting {
  /** The net worth on the date of the recording once the entries are saved, in scaled units. */
  net: bigint;
  /** Its change from the recording before, in scaled units, or null when no recording lies before. */
  change: bigint | null;
}

/**
 * The net worth on the date of a recording as it will be once the typed values are saved,
 * without recording anything. An entry counts only when it is a valid number and its rate is known.
 * A cleared holding loses its value on that date.
 */
export function resultingNetWorth(
  vault: Vault,
  values: Record<string, string | undefined>,
  rates: Record<string, string | undefined>,
  date: string,
  cleared: ReadonlySet<string> = new Set(),
): Resulting {
  const ratesNow: Rate[] = [...vault.rates];
  const holdings: Holding[] = vault.holdings.map((h) => {
    const typed = (values[h.id] ?? "").trim();
    const without = h.values.filter((v) => v.date !== date);
    if (!typed) {
      return cleared.has(h.id) ? { ...h, values: without } : h;
    }
    if (h.archived && !h.values.some((v) => v.date === date)) return h;
    const value = parseValue(typed);
    if (value === null) return h;
    const unit = unitOf(vault, h);
    if (unit !== vault.currency) {
      const rate = parseRate(rates[unit] ?? "");
      if (rate === null) return h;
      const at = ratesNow.findIndex((r) => r.unit === unit && r.date === date);
      const old = ratesNow[at];
      const next: Rate = old
        ? { ...old, rate }
        : { id: `typed-${unit}`, unit, date, rate, version: 1 };
      if (old) ratesNow[at] = next;
      else ratesNow.push(next);
    }
    const entry = { id: `typed-${h.id}`, date, value, version: 1 };
    return {
      ...h,
      values: [...without, entry].sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
      ),
    };
  });
  const after = { ...vault, holdings, rates: ratesNow };
  const net = netWorthOn(after, date);
  const prev = recordingBefore(vault, date);
  return {
    net,
    change:
      prev === undefined ? null : shownChange(net, netWorthOn(vault, prev)),
  };
}

/**
 * The change in the main currency that the typed entry of one holding causes, or null while the
 * entry does not count yet (empty, not a number, or without the rate it needs).
 */
export function entryChange(
  vault: Vault,
  holding: Holding,
  values: Record<string, string | undefined>,
  rates: Record<string, string | undefined>,
  date: string,
): bigint | null {
  const typed = (values[holding.id] ?? "").trim();
  if (!typed || parseValue(typed) === null) return null;
  if (holding.archived && !holding.values.some((v) => v.date === date))
    return null;
  const unit = unitOf(vault, holding);
  if (unit !== vault.currency && parseRate(rates[unit] ?? "") === null)
    return null;
  const alone = { ...vault, holdings: [holding] };
  const before = netWorthOn(alone, date);
  return shownChange(resultingNetWorth(alone, values, rates, date).net, before);
}
