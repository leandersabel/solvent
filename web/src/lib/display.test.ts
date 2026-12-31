import { describe, expect, it } from "vitest";
import { age, formatDate, parseDate } from "./display";

describe("formatDate", () => {
  it("writes the chosen order", () => {
    expect(formatDate("2026-03-07", "ymd")).toBe("2026-03-07");
    expect(formatDate("2026-03-07", "dmy")).toBe("07.03.2026");
    expect(formatDate("2026-03-07", "mdy")).toBe("03/07/2026");
    expect(formatDate("2026-03-07", "dmy-slash")).toBe("07/03/2026");
    expect(formatDate("2026-03-07", "dmon")).toBe("07 Mar 2026");
  });
});

describe("parseDate", () => {
  it("reads each format with or without leading zeros", () => {
    expect(parseDate("7.3.2026", "dmy")).toBe("2026-03-07");
    expect(parseDate("07/03/2026", "dmy-slash")).toBe("2026-03-07");
    expect(parseDate("3/7/2026", "mdy")).toBe("2026-03-07");
    expect(parseDate("2026-3-7", "ymd")).toBe("2026-03-07");
    expect(parseDate("7 Mar 2026", "dmon")).toBe("2026-03-07");
    expect(parseDate("7 3 2026", "dmon")).toBe("2026-03-07");
  });
  it("rejects other formats and impossible dates", () => {
    expect(parseDate("2026-03-07", "dmy")).toBeNull();
    expect(parseDate("31.02.2026", "dmy")).toBeNull();
    expect(parseDate("7 Foo 2026", "dmon")).toBeNull();
    expect(parseDate("", "ymd")).toBeNull();
  });
});

describe("age", () => {
  it("counts days, months and years", () => {
    expect(age("2026-03-07", "2026-03-07")).toBe("today");
    expect(age("2026-03-04", "2026-03-07")).toBe("3 days ago");
    expect(age("2026-01-26", "2026-03-07")).toBe("1 month ago");
    expect(age("2025-01-07", "2026-03-07")).toBe("1 year ago");
    expect(age("2024-03-07", "2026-03-07")).toBe("2 years ago");
  });
});
