import { describe, expect, it } from "vitest";
import { compactNumber, timeAgo } from "@/lib/format";

describe("timeAgo", () => {
  const now = new Date("2026-06-15T12:00:00Z");
  it.each([
    [10, "now"],
    [5 * 60, "5m"],
    [3 * 3600, "3h"],
    [2 * 86400, "2d"],
  ])("%is ago → %s", (sec, expected) => {
    expect(timeAgo(new Date(now.getTime() - sec * 1000), now)).toBe(expected);
  });
  it("shows a date after a week", () => {
    expect(timeAgo(new Date("2026-06-01T12:00:00Z"), now)).toBe("1 Jun");
    expect(timeAgo(new Date("2025-06-01T12:00:00Z"), now)).toBe("1 Jun 2025");
  });
});

describe("compactNumber", () => {
  it("abbreviates large counts", () => {
    expect(compactNumber(999)).toBe("999");
    expect(compactNumber(1500)).toBe("1.5K");
  });
});
