import { DECIMALS, parseRate, parseValue } from "./money";
import { netWorthOn, shownUnits } from "./period";
import { unitOf, type Holding, type Rate, type Vault } from "./vault";

export interface Resulting {
  /** The net worth today once the entries are saved, in scaled units. */
  net: bigint;
  /** Its change from the net worth today before, from the figures as shown, in scaled units. */
  change: bigint;
}

/**
 * The net worth as it will be once the typed values are saved, without recording anything.
 * An entry counts only when it is a valid number and its rate is known. A value for a date
 * counts only while the holding has no later value, as on Overview.
 */
export function resultingNetWorth(
  vault: Vault,
  values: Record<string, string | undefined>,
  rates: Record<string, string | undefined>,
  date: string,
  today: string,
): Resulting {
  const ratesNow: Rate[] = [...vault.rates];
  const holdings: Holding[] = vault.holdings.map((h) => {
    if (h.archived) return h;
    const value = parseValue(values[h.id] ?? "");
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
    const kept = h.values.filter((v) => v.date !== date);
    const typed = { id: `typed-${h.id}`, date, value, version: 1 };
    return {
      ...h,
      values: [...kept, typed].sort((a, b) =>
        a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
      ),
    };
  });
  const after = { ...vault, holdings, rates: ratesNow };
  const net = netWorthOn(after, today);
  const before = netWorthOn(vault, today);
  return {
    net,
    change: (shownUnits(net) - shownUnits(before)) * 10n ** BigInt(DECIMALS),
  };
}
