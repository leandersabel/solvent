/** Market rates as the server relays them: the amount of each unit per 1 EUR, with the day of the figure. */

export type Market = Record<string, { per_eur: string; day: string }>;

const SCALE = 20;
const GRAM = 311034768n; // troy ounce in grams, times 1e7

function scaled(text: string): bigint {
  const [w = "0", f = ""] = text.split(".");
  return BigInt(w + f.slice(0, SCALE).padEnd(SCALE, "0"));
}

/** The market rate of a unit in the main currency, with its day, or null when the market lacks it. */
export function marketRate(
  market: Market,
  main: string,
  unit: string,
  digits: number,
): { rate: string; day: string } | null {
  const gram = unit.endsWith("-g");
  const code = gram ? unit.slice(0, -2) : unit;
  const of = (c: string) =>
    c === "EUR" ? { per_eur: "1", day: "" } : market[c];
  const top = of(main);
  const bottom = of(code);
  if (!top || !bottom) return null;
  const den = scaled(bottom.per_eur) * (gram ? GRAM : 1n);
  if (den <= 0n) return null;
  const num =
    scaled(top.per_eur) * 10n ** BigInt(digits) * (gram ? 10n ** 7n : 1n);
  const q = (num * 2n + den) / (den * 2n);
  const text = q.toString().padStart(digits + 1, "0");
  const whole = text.slice(0, text.length - digits);
  const frac = text.slice(text.length - digits).replace(/0+$/, "");
  return {
    rate: frac ? `${whole}.${frac}` : whole,
    day: bottom.day || top.day,
  };
}
