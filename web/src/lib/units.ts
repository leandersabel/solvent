/** Units of a holding. A unit is a currency code, a metal code or "named:<name>". */

export interface UnitOption {
  code: string;
  label: string;
}

export const CURRENCIES = [
  "CHF", "EUR", "USD", "GBP", "JPY", "CAD", "AUD", "NZD", "SEK", "NOK", "DKK",
  "PLN", "CZK", "HUF", "RON", "BGN", "TRY", "CNY", "HKD", "SGD", "KRW", "INR",
  "IDR", "ILS", "MXN", "MYR", "PHP", "THB", "ZAR", "BRL", "ISK",
]; // prettier-ignore

export const METALS: UnitOption[] = [
  { code: "XAU-g", label: "Gold (g)" },
  { code: "XAU", label: "Gold (troy oz)" },
  { code: "XAG-g", label: "Silver (g)" },
  { code: "XAG", label: "Silver (troy oz)" },
  { code: "XPT-g", label: "Platinum (g)" },
  { code: "XPT", label: "Platinum (troy oz)" },
  { code: "XPD-g", label: "Palladium (g)" },
  { code: "XPD", label: "Palladium (troy oz)" },
];

export const NAMED = "named:";

export function isNamed(unit: string): boolean {
  return unit.startsWith(NAMED);
}

/** How a unit is written next to a value. */
export function unitLabel(unit: string): string {
  if (isNamed(unit)) return unit.slice(NAMED.length);
  return METALS.find((m) => m.code === unit)?.label ?? unit;
}

/** What the rate field of a unit is called. */
export function unitCode(unit: string): string {
  return isNamed(unit) ? unit.slice(NAMED.length) : unit;
}

/** Whether a market rate can exist for the unit. */
export function hasMarket(unit: string): boolean {
  return !isNamed(unit);
}
