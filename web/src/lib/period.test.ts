import { describe, expect, it } from "vitest";
import { monthsBack, shownUnits } from "./period";

describe("period", () => {
  it("goes back whole months", () => {
    expect(monthsBack("2026-12-28", 12)).toBe("2025-12-28");
  });
  it("rounds half away from zero", () => {
    expect(shownUnits(60000000n)).toBe(1n);
    expect(shownUnits(-60000000n)).toBe(-1n);
    expect(shownUnits(40000000n)).toBe(0n);
  });
});
