import { describe, expect, test } from "vitest";
import { marketRate, type Market } from "./rates";
import { convert, parseRate } from "./money";

const market: Market = {
  CHF: { per_eur: "0.9", day: "2024-01-05" },
  USD: { per_eur: "1", day: "2024-01-05" },
  JPY: { per_eur: "160.5", day: "2024-01-04" },
  XAU: { per_eur: "0.0003", day: "2024-01-05" },
};

describe("market rates", () => {
  test("currency in the main currency", () => {
    expect(marketRate(market, "CHF", "USD", 12)).toEqual({
      rate: "0.9",
      day: "2024-01-05",
    });
    expect(marketRate(market, "CHF", "EUR", 12)?.rate).toBe("0.9");
    expect(marketRate(market, "EUR", "USD", 12)?.rate).toBe("1");
  });
  test("small rates keep their digits", () => {
    expect(marketRate(market, "CHF", "JPY", 12)).toEqual({
      rate: "0.005607476636",
      day: "2024-01-04",
    });
  });
  test("gold per troy ounce and per gram", () => {
    expect(marketRate(market, "CHF", "XAU", 12)?.rate).toBe("3000");
    expect(marketRate(market, "CHF", "XAU-g", 12)?.rate).toBe(
      "96.452239705884",
    );
  });
  test("silver, platinum and palladium per gram", () => {
    const m = {
      ...market,
      XAG: { per_eur: "0.02", day: "2024-01-05" },
    };
    expect(marketRate(m, "CHF", "XAG", 6)?.rate).toBe("45");
    expect(marketRate(m, "CHF", "XAG-g", 6)?.rate).toBe("1.446784");
  });
  test("missing units give nothing", () => {
    expect(marketRate(market, "CHF", "XAG", 12)).toBeNull();
  });
});

describe("conversion", () => {
  test("is exact", () => {
    expect(convert("0.10", "10") + convert("0.20", "10")).toBe(300000000n);
    expect(convert("-1000", "0.95")).toBe(-95000000000n);
  });
  test("rates must be positive numbers", () => {
    expect(parseRate("0.00612")).toBe("0.00612");
    for (const bad of ["abc", "0", "-1", ""]) expect(parseRate(bad)).toBeNull();
  });
});
