import { describe, expect, it } from "vitest";
import { changePercent, monthsBack, shownUnits, type Period } from "./period";
import type { Vault } from "./vault";

describe("period", () => {
  it("goes back whole months", () => {
    expect(monthsBack("2026-12-28", 12)).toBe("2025-12-28");
  });
  it("rounds half away from zero", () => {
    expect(shownUnits(60000000n)).toBe(1n);
    expect(shownUnits(-60000000n)).toBe(-1n);
    expect(shownUnits(40000000n)).toBe(0n);
  });
  const v = (a: string, b: string) =>
    ({
      currency: "CHF",
      rates: [],
      dimensions: [],
      holdings: [
        {
          id: "h",
          name: "h",
          version: 1,
          filed: {},
          values: [
            { id: "2", date: "2026-06-01", value: b, version: 1 },
            { id: "1", date: "2025-01-01", value: a, version: 1 },
          ],
        },
      ],
    }) as unknown as Vault;
  const p = { start: "2025-06-01", end: "2026-06-01" } as Period;
  it("gives the change in percent with one decimal", () => {
    expect(changePercent(v("1000", "1031"), p)).toBe("+3.1%");
    expect(changePercent(v("1000", "400"), p)).toBe("-60.0%");
    expect(changePercent(v("1000", "1005"), p)).toBe("+0.5%");
  });
  it("gives no percent from zero or a negative start", () => {
    expect(changePercent(v("0", "500"), p)).toBeNull();
    expect(changePercent(v("-1000", "-400"), p)).toBeNull();
  });
});
