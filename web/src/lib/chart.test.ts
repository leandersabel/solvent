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

describe("chartData", () => {
  it("has the start, the end and the recorded dates between", () => {
    const c = chartData(
      vault,
      { start: "2026-01-01", end: "2026-12-01" },
      undefined,
    );
    expect(c.points.map((p) => p.date)).toEqual([
      "2026-01-01",
      "2026-05-01",
      "2026-12-01",
    ]);
    expect(c.points.map((p) => p.recorded)).toEqual([false, true, false]);
  });
  it("splits by category and leaves out unused ones", () => {
    const d = vault.dimensions[0];
    const c = chartData(vault, { start: "2026-01-01", end: "2026-12-01" }, d);
    expect(c.parts.map((p) => p.name)).toEqual(["Cash", "Not filed"]);
    expect(c.points[0].values["c"]).toBe(40n);
    expect(c.points[2].values["c"]).toBe(60n);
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
