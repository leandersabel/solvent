import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
vi.mock("./api", () => ({
  api: {
    put: vi.fn(async (rec: { id: string }) => {
      calls.push(`put ${rec.id}`);
    }),
    remove: vi.fn(async (id: string) => {
      calls.push(`remove ${id}`);
    }),
  },
}));
vi.mock("./crypto", async (orig) => ({
  ...(await orig<typeof import("./crypto")>()),
  sealRecord: vi.fn(async (_k: unknown, m: { id: string }) => ({
    id: m.id,
    type: "x",
    version: 1,
    data: "",
  })),
}));

import {
  addHolding,
  byPosition,
  deleteRecording,
  moveRecording,
  saveRecording,
  sharingRate,
} from "./vault";
import type { Holding, Vault } from "./vault";

function make(): { vault: Vault; s: Holding; c: Holding } {
  const s: Holding = {
    id: "s",
    name: "s",
    version: 1,
    values: [{ id: "vs1", date: "2026-03-01", value: "1000", version: 1 }],
  };
  const c: Holding = {
    id: "c",
    name: "c",
    unit: "USD",
    version: 1,
    values: [{ id: "vc1", date: "2026-03-01", value: "100", version: 1 }],
  };
  const vault = {
    accountId: "a",
    entries: new Map(),
    manifestSeq: 0,
    currency: "CHF",
    holdings: [s, c],
    rates: [
      { id: "r1", unit: "USD", date: "2026-03-01", rate: "0.9", version: 1 },
    ],
  } as unknown as Vault;
  return { vault, s, c };
}

beforeEach(() => {
  calls.length = 0;
});

describe("recordings in the vault", () => {
  it("writes only values that differ and removes cleared ones", async () => {
    const { vault, s, c } = make();
    await saveRecording(
      vault,
      "2026-03-01",
      [{ holding: s, value: "1000" }],
      [c],
      [],
    );
    expect(calls).toEqual(["remove vc1"]);
    expect(c.values).toEqual([]);
  });
  it("moves values, rates first and old rates last", async () => {
    const { vault, s } = make();
    await moveRecording(vault, "2026-03-01", "2026-02-01", [
      { unit: "USD", rate: "0.9" },
    ]);
    expect(calls[0]).toMatch(/^put /);
    expect(calls.at(-1)).toBe("remove r1");
    expect(s.values[0]?.date).toBe("2026-02-01");
    expect(vault.rates.map((r) => r.date)).toEqual(["2026-02-01"]);
  });
  it("deletes values and rates of a date and keeps holdings", async () => {
    const { vault, s } = make();
    await deleteRecording(vault, "2026-03-01");
    expect(s.values).toEqual([]);
    expect(vault.rates).toEqual([]);
    expect(vault.holdings).toHaveLength(2);
  });
});

describe("lastRate", () => {
  const rate = (date: string, r: string) => ({
    id: date,
    unit: "u",
    date,
    rate: r,
    version: 1,
  });
  it("gives the latest rate before the date and the day it last changed", async () => {
    const { lastRate } = await import("./vault");
    const v = {
      rates: [
        rate("2026-01-01", "20"),
        rate("2026-02-01", "30"),
        rate("2026-03-01", "30"),
        rate("2026-06-01", "40"),
      ],
    } as unknown as Vault;
    expect(lastRate(v, "u", "2026-04-01")).toEqual({
      rate: "30",
      since: "2026-02-01",
    });
    expect(lastRate(v, "u", "2026-01-01")).toBeUndefined();
  });
});

describe("sharingRate", () => {
  const mk = (id: string, unit: string, date: string, archived?: string) =>
    ({
      id,
      name: id,
      unit,
      archived,
      version: 1,
      values: [{ id: id + "v", date, value: "1", version: 1 }],
    }) as unknown as Holding;
  const vault = {
    currency: "CHF",
    rates: [
      { id: "r", unit: "USD", date: "2026-12-31", rate: "0.9", version: 1 },
    ],
    holdings: [
      mk("A", "USD", "2026-12-31"),
      mk("B", "USD", "2026-12-31", "2027-01-01"),
      mk("C", "USD", "2026-12-30"),
      mk("D", "EUR", "2026-12-31"),
    ],
  } as unknown as Vault;
  it("names other holdings with a value on the date, archived included", () => {
    expect(
      sharingRate(vault, "USD", "2026-12-31", "0.85", vault.holdings[0]),
    ).toEqual(["B"]);
  });
  it("is empty when the rate is unchanged", () => {
    expect(
      sharingRate(vault, "USD", "2026-12-31", "0.90", vault.holdings[0]),
    ).toEqual([]);
  });
});

describe("adding a holding with its filing", () => {
  it("keeps the filing on the new holding", async () => {
    const { vault } = make();
    const h = await addHolding(
      vault,
      "n",
      "5",
      "2026-03-02",
      undefined,
      undefined,
      { d1: "c1" },
    );
    expect(h.filed).toEqual({ d1: "c1" });
    const plain = await addHolding(
      vault,
      "m",
      "5",
      "2026-03-02",
      undefined,
      undefined,
      {},
    );
    expect(plain.filed).toBeUndefined();
  });
});

describe("byPosition", () => {
  const d = (name: string, position?: number) => ({
    id: name,
    name,
    categories: [],
    position,
    version: 1,
  });
  it("puts dimensions without a position alphabetically first", () => {
    const list = byPosition([d("Region"), d("Liquidity"), d("Currency", 0)]);
    expect(list.map((x) => x.name)).toEqual([
      "Liquidity",
      "Region",
      "Currency",
    ]);
  });
  it("follows the positions", () => {
    const list = byPosition([d("A", 1), d("B", 0)]);
    expect(list.map((x) => x.name)).toEqual(["B", "A"]);
  });
});
