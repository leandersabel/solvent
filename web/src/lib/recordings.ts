import { DECIMALS } from "./money";
import { netWorthOn, shownUnits } from "./period";
import type { Holding, Value, Vault } from "./vault";

/** An entry of the list of recordings. */
export interface RecordingEntry {
  date: string;
  /** The net worth on that date, in scaled units. */
  net: bigint;
  /** Its change from the recording before, from the figures as shown, or null when none lies before. */
  change: bigint | null;
}

/** The dates that have a value, newest first. Each is a recording. */
export function recordingDates(vault: Vault): string[] {
  const dates = new Set<string>();
  for (const h of vault.holdings) for (const v of h.values) dates.add(v.date);
  return [...dates].sort().reverse();
}

/** The change between two net worths as the figures shown, in scaled units. */
export function shownChange(net: bigint, before: bigint): bigint {
  return (shownUnits(net) - shownUnits(before)) * 10n ** BigInt(DECIMALS);
}

/** The recordings of a vault, newest first, with their net worth and change from the one before. */
export function recordings(vault: Vault): RecordingEntry[] {
  const dates = recordingDates(vault);
  const nets = dates.map((d) => netWorthOn(vault, d));
  return dates.map((date, i) => {
    const net = nets[i] ?? 0n;
    const before = nets[i + 1];
    return {
      date,
      net,
      change: before === undefined ? null : shownChange(net, before),
    };
  });
}

/** The latest recording date before a date, if any. */
export function recordingBefore(
  vault: Vault,
  date: string,
): string | undefined {
  return recordingDates(vault).find((d) => d < date);
}

/** The value a holding has on a date. */
export function valueOn(h: Holding, date: string): Value | undefined {
  return h.values.find((v) => v.date === date);
}

/** The latest value of a holding before a date. */
export function valueBefore(h: Holding, date: string): Value | undefined {
  return h.values.find((v) => v.date < date);
}

/** The holdings a recording shows: the active ones and archived ones with a value on that date. */
export function holdingsOf(vault: Vault, date: string): Holding[] {
  return vault.holdings.filter((h) => !h.archived || valueOn(h, date));
}

/** The values recorded on a date, by holding id. */
export function recordedValues(
  vault: Vault,
  date: string,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const h of vault.holdings) {
    const v = valueOn(h, date);
    if (v) out[h.id] = v.value;
  }
  return out;
}
