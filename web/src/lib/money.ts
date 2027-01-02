/** Exact money. A value is a decimal string such as "-1234.50"; arithmetic uses BigInt. */

const PATTERN = /^[+-]?(\d+([.,]\d+)?|[.,]\d+)$/;
/** Digits after the point that totals keep. Values with more are refused. */
export const DECIMALS = 8;

/** Cleans a typed value to canonical form, or returns null when it is not a number. */
export function parseValue(
  text: string,
  decimals: number = DECIMALS,
): string | null {
  const t = text.trim().replace(/['’\s]/g, "");
  if (!PATTERN.test(t)) return null;
  const neg = t.startsWith("-");
  const [whole = "", frac = ""] = t
    .replace(/^[+-]/, "")
    .replace(",", ".")
    .split(".");
  if (frac.length > decimals || whole.length > 15) return null;
  const w = whole.replace(/^0+(?=\d)/, "") || "0";
  const f = frac;
  const zero = /^0*$/.test(w + f);
  return `${neg && !zero ? "-" : ""}${w}${f ? "." + f : ""}`;
}

/** Scaled integer of a canonical value. */
export function toUnits(value: string, decimals: number = DECIMALS): bigint {
  const neg = value.startsWith("-");
  const [w = "0", f = ""] = value.replace("-", "").split(".");
  const n = BigInt(w + f.padEnd(decimals, "0"));
  return neg ? -n : n;
}

const SCALE = 10n ** BigInt(DECIMALS);

export function sum(values: string[]): bigint {
  return values.reduce((acc, v) => acc + toUnits(v), 0n);
}

/** Whole units, half away from zero, with the thousands mark for display. */
export function formatUnits(units: bigint, mark: string = ""): string {
  const neg = units < 0n;
  const abs = neg ? -units : units;
  const whole = (abs + SCALE / 2n) / SCALE;
  const digits = String(whole).replace(/\B(?=(\d{3})+$)/g, mark);
  return `${neg && whole !== 0n ? "-" : ""}${digits}`;
}

export function format(value: string, mark: string = ""): string {
  return formatUnits(toUnits(value), mark);
}

/** An amount of a metal or named unit with the decimals as typed. The decimal mark is a point, or a comma when the thousands mark is a point. */
export function formatAmount(value: string, mark: string = ""): string {
  const neg = value.startsWith("-");
  const [whole = "0", frac = ""] = value.replace("-", "").split(".");
  const digits = whole.replace(/\B(?=(\d{3})+$)/g, mark);
  const point = mark === "." ? "," : ".";
  return `${neg ? "-" : ""}${digits}${frac ? point + frac : ""}`;
}

/** Digits after the point that a rate keeps. */
export const RATE_DECIMALS = 12;

/** Cleans a typed rate, or returns null when it is not a positive number. */
export function parseRate(text: string): string | null {
  const clean = parseValue(text, RATE_DECIMALS);
  return clean === null || toUnits(clean, RATE_DECIMALS) <= 0n ? null : clean;
}

/** A value in its own unit as units of the main currency, rounded half away from zero. */
export function convert(value: string, rate: string): bigint {
  const scale = 10n ** BigInt(RATE_DECIMALS);
  const product = toUnits(value) * toUnits(rate, RATE_DECIMALS);
  const half = scale / 2n;
  return product < 0n ? -((-product + half) / scale) : (product + half) / scale;
}
