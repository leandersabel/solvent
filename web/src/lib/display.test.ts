import { describe, expect, it } from "vitest";
import { age, formatDate } from "./display";

describe("formatDate", () => {
  it("writes the chosen order", () => {
    expect(formatDate("2026-03-07", "ymd")).toBe("2026-03-07");
    expect(formatDate("2026-03-07", "dmy")).toBe("07.03.2026");
    expect(formatDate("2026-03-07", "mdy")).toBe("03/07/2026");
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
