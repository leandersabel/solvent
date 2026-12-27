import { describe, expect, test } from "vitest";
import { format, formatUnits, parseValue, sum } from "./money";

describe("money", () => {
  test("parses and cleans numbers", () => {
    expect(parseValue("1000")).toBe("1000");
    expect(parseValue(" -0012,50 ")).toBe("-12.5");
    expect(parseValue("1’000.10")).toBe("1000.1");
    expect(parseValue("-0")).toBe("0");
  });
  test("refuses what is not a number", () => {
    for (const bad of ["abc", "", "1.2.3", "1e5", "--1", "1.123456789"])
      expect(parseValue(bad)).toBeNull();
  });
  test("totals are exact", () => {
    expect(formatUnits(sum(["0.10", "0.20", "0.20"]))).toBe("1");
    expect(formatUnits(sum(["0.40", "0.40"]))).toBe("1");
    expect(format("0.40")).toBe("0");
  });
  test("rounds half away from zero", () => {
    expect(format("0.5")).toBe("1");
    expect(format("-0.5")).toBe("-1");
    expect(format("-0.4")).toBe("0");
    expect(format("-500000")).toBe("-500000");
    expect(format("98765.43")).toBe("98765");
  });
});
