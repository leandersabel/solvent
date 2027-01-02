import { describe, expect, test } from "vitest";
import { format, formatAmount, formatUnits as fu, parseValue } from "./money";

describe("money", () => {
  test("parses and cleans numbers", () => {
    expect(parseValue(" -0012,50 ")).toBe("-12.50");
    expect(parseValue("-0")).toBe("0");
  });
  test("refuses what is not a number", () => {
    for (const bad of ["abc", "", "1.2.3", "1e5", "--1", "1.123456789"])
      expect(parseValue(bad)).toBeNull();
  });
  test("rounds half away from zero", () => {
    expect(format("0.5")).toBe("1");
    expect(format("-0.5")).toBe("-1");
    expect(format("-0.4")).toBe("0");
    expect(format("-500000")).toBe("-500000");
    expect(format("98765.43")).toBe("98765");
  });
});
describe("thousands mark", () => {
  test("groups whole units", () => {
    expect(fu(123456700000000n, "'")).toBe("1'234'567");
    expect(fu(-150000000000n, ",")).toBe("-1,500");
    expect(fu(500000000n, ",")).toBe("5");
  });
});
describe("formatAmount", () => {
  test("keeps the typed decimals", () => {
    expect(formatAmount("0.4")).toBe("0.4");
    expect(formatAmount("-1234.50", "'")).toBe("-1'234.50");
  });
  test("uses a comma when the point groups thousands", () => {
    expect(formatAmount("1234.5", ".")).toBe("1.234,5");
  });
});
