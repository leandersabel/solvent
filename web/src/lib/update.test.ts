import { describe, expect, it } from "vitest";
import { toUnits } from "./money";
import { resultingNetWorth } from "./update";
import type { Holding, Vault } from "./vault";

function h(id: string, date: string, value: string, unit?: string): Holding {
  return {
    id,
    name: id,
    unit,
    version: 1,
    values: [{ id: "v" + id, date, value, version: 1 }],
  };
}
const vault = {
  currency: "CHF",
  rates: [{ id: "r", unit: "USD", date: "2026-01-01", rate: "1", version: 1 }],
  dimensions: [],
  holdings: [h("s", "2026-01-01", "1000"), h("b", "2026-01-01", "100", "USD")],
} as unknown as Vault;

describe("resultingNetWorth", () => {
  it("counts valid entries only", () => {
    const r = resultingNetWorth(vault, { s: "1200", b: "x" }, {}, "2026-02-01");
    expect(r.net).toBe(toUnits("1300"));
    expect(r.change).toBe(toUnits("200"));
  });
  it("needs a rate for a foreign unit", () => {
    expect(
      resultingNetWorth(vault, { b: "200" }, {}, "2026-02-01").change,
    ).toBe(0n);
    const r = resultingNetWorth(
      vault,
      { b: "200" },
      { USD: "0.9" },
      "2026-02-01",
    );
    expect(r.net).toBe(toUnits("1180"));
  });
  it("counts a value on its date only up to later values", () => {
    const r = resultingNetWorth(vault, { s: "5" }, {}, "2025-12-01");
    expect(r.net).toBe(toUnits("5"));
    expect(r.change).toBeNull();
  });
  it("counts the date of the recording", () => {
    const r = resultingNetWorth(vault, { s: "5" }, {}, "2026-01-01");
    expect(r.net).toBe(toUnits("105"));
    expect(r.change).toBeNull();
  });
  it("drops a cleared value", () => {
    const r = resultingNetWorth(vault, {}, {}, "2026-01-01", new Set(["s"]));
    expect(r.net).toBe(toUnits("100"));
  });
});
