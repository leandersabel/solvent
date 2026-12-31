import { describe, expect, it } from "vitest";
import { toUnits } from "./money";
import {
  holdingsOf,
  recordedValues,
  recordingBefore,
  recordingDates,
  recordings,
  valueBefore,
} from "./recordings";
import type { Holding, Vault } from "./vault";

function h(id: string, values: [string, string][], archived?: string): Holding {
  return {
    id,
    name: id,
    archived,
    version: 1,
    values: values.map(([date, value]) => ({
      id: id + date,
      date,
      value,
      version: 1,
    })),
  };
}
const vault = {
  currency: "CHF",
  rates: [],
  dimensions: [],
  holdings: [
    h("s", [
      ["2026-03-01", "1200"],
      ["2026-02-01", "1000"],
    ]),
    h("c", [["2026-03-01", "300"]]),
    h("old", [["2026-02-01", "500"]], "2026-02-15"),
  ],
} as unknown as Vault;

describe("recordings", () => {
  it("lists the dates newest first", () => {
    expect(recordingDates(vault)).toEqual(["2026-03-01", "2026-02-01"]);
  });
  it("gives net worth and change from the one before", () => {
    const [a, b] = recordings(vault);
    expect(a?.net).toBe(toUnits("1500"));
    expect(a?.change).toBe(toUnits("0"));
    expect(b?.net).toBe(toUnits("1500"));
    expect(b?.change).toBeNull();
  });
  it("finds the recording before a date", () => {
    expect(recordingBefore(vault, "2026-03-01")).toBe("2026-02-01");
    expect(recordingBefore(vault, "2026-02-01")).toBeUndefined();
  });
  it("finds the latest value before a date", () => {
    expect(valueBefore(vault.holdings[0]!, "2026-03-01")?.value).toBe("1000");
    expect(valueBefore(vault.holdings[0]!, "2026-02-01")).toBeUndefined();
  });
  it("shows archived holdings only with a value", () => {
    expect(holdingsOf(vault, "2026-02-01").map((x) => x.id)).toContain("old");
    expect(holdingsOf(vault, "2026-03-01").map((x) => x.id)).not.toContain(
      "old",
    );
  });
  it("reads the recorded values of a date", () => {
    expect(recordedValues(vault, "2026-03-01")).toEqual({
      s: "1200",
      c: "300",
    });
  });
});
