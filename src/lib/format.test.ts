import { describe, it, expect, vi, afterEach } from "vitest";
import { formatTokens, formatCost, formatTimeAgo } from "./format";

describe("formatTokens", () => {
  it("returns raw number below 1K", () => {
    expect(formatTokens(0)).toBe("0");
    expect(formatTokens(999)).toBe("999");
  });

  it("formats thousands as X.XK", () => {
    expect(formatTokens(1_000)).toBe("1.0K");
    expect(formatTokens(12_345)).toBe("12.3K");
    expect(formatTokens(999_999)).toBe("1000.0K");
  });

  it("formats millions as X.XM", () => {
    expect(formatTokens(1_000_000)).toBe("1.0M");
    expect(formatTokens(2_500_000)).toBe("2.5M");
  });
});

describe("formatCost", () => {
  it("formats as dollar with 2 decimals", () => {
    expect(formatCost(0)).toBe("$0.00");
    expect(formatCost(1.5)).toBe("$1.50");
    expect(formatCost(12.345)).toBe("$12.35");
  });
});

describe("formatTimeAgo", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns Never for null", () => {
    expect(formatTimeAgo(null)).toBe("Never");
  });

  it("returns 'just now' for recent dates", () => {
    const now = new Date();
    expect(formatTimeAgo(now)).toBe("just now");
  });

  it("returns seconds ago", () => {
    vi.spyOn(Date, "now").mockReturnValue(45_000);
    const date = new Date(0); // epoch
    expect(formatTimeAgo(date)).toBe("45s ago");
  });

  it("returns minutes ago", () => {
    vi.spyOn(Date, "now").mockReturnValue(180_000);
    const date = new Date(0);
    expect(formatTimeAgo(date)).toBe("3m ago");
  });

  it("returns hours ago", () => {
    vi.spyOn(Date, "now").mockReturnValue(7_200_000);
    const date = new Date(0);
    expect(formatTimeAgo(date)).toBe("2h ago");
  });
});
