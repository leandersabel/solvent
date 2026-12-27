/** Exact money. A value is a decimal string such as "-1234.50"; arithmetic uses BigInt. */

const PATTERN = /^[+-]?(\d+([.,]\d+)?|[.,]\d+)$/;
/** Digits after the point that totals keep. Values with more are refused. */
export const DECIMALS = 8;

/** Cleans a typed value to canonical form, or returns null when it is not a number. */
export function parseValue(text: string): string | null {
  const t = text.trim().replace(/['’\s]/g, "");
  if (!PATTERN.test(t)) return null;
  const neg = t.startsWith("-");
  const [whole = "", frac = ""] = t
    .replace(/^[+-]/, "")
    .replace(",", ".")
    .split(".");
  if (frac.length > DECIMALS || whole.length > 15) return null;
  const w = whole.replace(/^0+(?=\d)/, "") || "0";
  const f = frac.replace(/0+$/, "");
  const zero = /^0*$/.test(w + f);
  return `${neg && !zero ? "-" : ""}${w}${f ? "." + f : ""}`;
}

/** Scaled integer of a canonical value. */
export function toUnits(value: string): bigint {
  const neg = value.startsWith("-");
  const [w = "0", f = ""] = value.replace("-", "").split(".");
  const n = BigInt(w + f.padEnd(DECIMALS, "0"));
  return neg ? -n : n;
}

const SCALE = 10n ** BigInt(DECIMALS);

export function sum(values: string[]): bigint {
  return values.reduce((acc, v) => acc + toUnits(v), 0n);
}

/** Whole units, half away from zero. */
export function formatUnits(units: bigint): string {
  const neg = units < 0n;
  const abs = neg ? -units : units;
  const whole = (abs + SCALE / 2n) / SCALE;
  return `${neg && whole !== 0n ? "-" : ""}${whole}`;
}

export function format(value: string): string {
  return formatUnits(toUnits(value));
}
