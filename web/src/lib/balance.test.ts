import { describe, expect, it } from "vitest";
import { toUnits } from "./money";
import { categoryColour, categoryPattern, groupAssets, sheet } from "./balance";
import type { Dimension, Holding, Vault } from "./vault";

const dim: Dimension = {
  id: "d",
  name: "Liquidity",
  version: 1,
  categories: ["a", "b", "c", "d", "e"].map((id) => ({
    id,
    name: id.toUpperCase(),
  })),
};
function holding(id: string, value: string, cat?: string): Holding {
  return {
    id,
    name: id,
    version: 1,
    values: [{ id: "v" + id, date: "2026-01-01", value, version: 1 }],
    filed: cat ? { d: cat } : {},
  } as unknown as Holding;
}
const vault = {
  currency: "CHF",
  rates: [],
  dimensions: [dim],
  holdings: [],
} as unknown as Vault;

describe("balance", () => {
  it("splits by sign and adds up", () => {
    const s = sheet(vault, [holding("1", "1000"), holding("2", "-400")]);
    expect([s.assetsTotal, s.debtsTotal, s.net]).toEqual([
      toUnits("1000"),
      toUnits("-400"),
      toUnits("600"),
    ]);
  });
  it("groups with Not filed last and skips empty categories", () => {
    const g = groupAssets(
      vault,
      [holding("1", "5"), holding("2", "7", "b"), holding("3", "9", "b")],
      dim,
    );
    expect(g.map((x) => x.name)).toEqual(["B", null]);
    expect(g[0]?.colour).toBe("#2b6b7a");
    expect(g[1]?.colour).toBe("#d9e3e6");
  });
  it("repeats colours from the fifth category with a pattern", () => {
    expect(categoryColour(4)).toBe(categoryColour(0));
    expect(categoryPattern(0)).toBe("none");
    expect(categoryPattern(4)).not.toBe("none");
  });
});
