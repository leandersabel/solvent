import { describe, expect, it } from "vitest";
import { chartData, overviewData } from "./chart";
import type { Vault } from "./vault";

const vault = {
  currency: "CHF",
  rates: [],
  units: [],
  dimensions: [
    { id: "d", name: "L", categories: [{ id: "c", name: "Cash" }], version: 1 },
  ],
  holdings: [
    {
      id: "a",
      name: "A",
      filed: { d: "c" },
      version: 1,
      values: [
        { date: "2026-05-01", value: "60", version: 1 },
        { date: "2025-01-01", value: "40", version: 1 },
      ],
    },
    {
      id: "b",
      name: "B",
      version: 1,
      values: [{ date: "2026-05-01", value: "10", version: 1 }],
    },
  ],
} as unknown as Vault;

const P = { start: "2026-01-01", end: "2026-12-01" };

describe("chartData", () => {
  it("has the start, the end and the recorded dates between", () => {
    const c = chartData(vault, P, undefined);
    expect(c.points.map((p) => p.date)).toEqual([
      "2026-01-01",
      "2026-05-01",
      "2026-12-01",
    ]);
    expect(c.points.map((p) => p.recorded)).toEqual([false, true, false]);
  });
  it("splits assets by category and leaves out unused ones", () => {
    const c = chartData(vault, P, vault.dimensions[0]);
    expect(c.bands.map((b) => b.name)).toEqual(["Cash", "Not filed"]);
    expect(c.points[0].values["c"]).toBe(40n);
    expect(c.points[2].values["c"]).toBe(60n);
  });
  it("keeps one asset band without a split", () => {
    const c = chartData(vault, P, undefined);
    expect(c.bands.map((b) => b.kind)).toEqual(["asset"]);
    expect(c.points[2].net).toBe(70n);
  });
  it("shows debts one by one and combines all but the three largest", () => {
    const debt = (id: string, value: string) => ({
      id,
      name: id,
      version: 1,
      values: [{ date: "2025-01-01", value, version: 1 }],
    });
    const v = {
      currency: "CHF",
      rates: [],
      units: [],
      dimensions: [],
      holdings: [
        debt("A", "100"),
        debt("M", "-500"),
        debt("C", "-30"),
        debt("D", "-3"),
        debt("E", "-1"),
      ],
    } as unknown as Vault;
    const c = chartData(v, P, undefined);
    expect(c.bands.map((b) => b.name)).toEqual([
      "Assets",
      "M",
      "C",
      "Other debts",
    ]);
    const last = c.points[c.points.length - 1];
    expect(last.values["\u0000other-debts"]).toBe(-4n);
    expect(last.net).toBe(-434n);
  });
});

describe("overviewData", () => {
  it("counts a holding as an asset or a debt by its sign on each date", () => {
    const v = {
      currency: "CHF",
      rates: [],
      units: [],
      dimensions: [],
      holdings: [
        {
          id: "a",
          name: "A",
          version: 1,
          values: [
            { date: "2026-05-01", value: "-100", version: 1 },
            { date: "2025-01-01", value: "200", version: 1 },
          ],
        },
      ],
    } as unknown as Vault;
    const pts = overviewData(v, { start: "2026-01-01", end: "2026-12-01" });
    expect(pts.map((p) => [p.assets, p.debts, p.net])).toEqual([
      [200n, 0n, 200n],
      [0n, -100n, -100n],
      [0n, -100n, -100n],
    ]);
  });
});
