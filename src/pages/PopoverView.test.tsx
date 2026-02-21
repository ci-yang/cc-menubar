import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock hooks before importing PopoverView
const mockUseQuickStats = vi.fn();
const mockUseDailyStats = vi.fn();
const mockUseCacheEfficiency = vi.fn();
const mockUseQuotaInfo = vi.fn();

vi.mock("@/hooks/useQuickStats", () => ({
  useQuickStats: () => mockUseQuickStats(),
}));
vi.mock("@/hooks/useDailyStats", () => ({
  useDailyStats: () => mockUseDailyStats(),
}));
vi.mock("@/hooks/useCacheEfficiency", () => ({
  useCacheEfficiency: () => mockUseCacheEfficiency(),
}));
vi.mock("@/hooks/useQuotaInfo", () => ({
  useQuotaInfo: () => mockUseQuotaInfo(),
}));
vi.mock("@/hooks/useStatsUpdated", () => ({
  useStatsUpdated: vi.fn(),
}));

import PopoverView from "./PopoverView";

// Helper to build a mock useQuery result
function queryResult(overrides: Record<string, unknown>) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    isFetching: false,
    ...overrides,
  };
}

describe("PopoverView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading state when queries are loading", () => {
    mockUseQuickStats.mockReturnValue(queryResult({ isLoading: true }));
    mockUseDailyStats.mockReturnValue(queryResult({ isLoading: true }));
    mockUseCacheEfficiency.mockReturnValue(queryResult({ isLoading: true }));
    mockUseQuotaInfo.mockReturnValue(queryResult({ isLoading: true }));

    const { container } = render(<PopoverView />);
    // Loading state uses Skeleton components
    const skeletons = container.querySelectorAll("[data-slot='skeleton']");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renders error state when all queries fail", () => {
    mockUseQuickStats.mockReturnValue(queryResult({ isError: true }));
    mockUseDailyStats.mockReturnValue(queryResult({ isError: true }));
    mockUseCacheEfficiency.mockReturnValue(queryResult({ isError: true }));
    mockUseQuotaInfo.mockReturnValue(queryResult({ isError: true }));

    render(<PopoverView />);
    expect(screen.getByText("Unable to load stats")).toBeInTheDocument();
    expect(screen.getByText("Retrying...")).toBeInTheDocument();
  });

  it("renders empty state when all values are zero", () => {
    mockUseQuickStats.mockReturnValue(
      queryResult({
        data: {
          todayTokens: 0,
          todayCost: 0,
          todaySessions: 0,
          todayMessages: 0,
          totalCost: 0,
        },
      }),
    );
    mockUseDailyStats.mockReturnValue(queryResult({ data: [] }));
    mockUseCacheEfficiency.mockReturnValue(queryResult({ data: [] }));
    mockUseQuotaInfo.mockReturnValue(queryResult({ data: { available: false } }));

    render(<PopoverView />);
    expect(screen.getByText("No usage data yet")).toBeInTheDocument();
  });

  it("renders loaded state with data", () => {
    mockUseQuickStats.mockReturnValue(
      queryResult({
        data: {
          todayTokens: 50_000,
          todayCost: 5.25,
          todaySessions: 3,
          todayMessages: 10,
          totalCost: 100.0,
        },
      }),
    );
    mockUseDailyStats.mockReturnValue(
      queryResult({
        data: [
          { date: "2026-02-14", tokensByModel: {}, totalTokens: 10000, totalCost: 1.0 },
          { date: "2026-02-15", tokensByModel: {}, totalTokens: 20000, totalCost: 2.0 },
          { date: "2026-02-16", tokensByModel: {}, totalTokens: 15000, totalCost: 1.5 },
          { date: "2026-02-17", tokensByModel: {}, totalTokens: 18000, totalCost: 1.8 },
          { date: "2026-02-18", tokensByModel: {}, totalTokens: 22000, totalCost: 2.2 },
          { date: "2026-02-19", tokensByModel: {}, totalTokens: 25000, totalCost: 2.5 },
          { date: "2026-02-20", tokensByModel: {}, totalTokens: 50000, totalCost: 5.25 },
        ],
      }),
    );
    mockUseCacheEfficiency.mockReturnValue(
      queryResult({
        data: [
          {
            model: "claude-3-opus",
            ratio: 0.8,
            cacheReadTokens: 8000,
            totalInputTokens: 10000,
          },
        ],
      }),
    );
    mockUseQuotaInfo.mockReturnValue(
      queryResult({ data: { available: false } }),
    );

    render(<PopoverView />);
    // Hero cost label always visible
    expect(screen.getByText("Today's Cost")).toBeInTheDocument();
    // Table headers
    expect(screen.getByText("TOKENS")).toBeInTheDocument();
    expect(screen.getByText("COST")).toBeInTheDocument();
    // Row labels
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText("Week")).toBeInTheDocument();
    expect(screen.getByText("Period")).toBeInTheDocument();
    // Sparkline section
    expect(screen.getByText("7-Day Trend")).toBeInTheDocument();
    expect(screen.getByText("Cache")).toBeInTheDocument();
  });

  it("renders quota unavailable in loaded state", () => {
    mockUseQuickStats.mockReturnValue(
      queryResult({
        data: {
          todayTokens: 50_000,
          todayCost: 5.25,
          todaySessions: 3,
          todayMessages: 10,
          totalCost: 100.0,
        },
      }),
    );
    mockUseDailyStats.mockReturnValue(
      queryResult({
        data: [
          { date: "2026-02-20", tokensByModel: {}, totalTokens: 50000, totalCost: 5.25 },
        ],
      }),
    );
    mockUseCacheEfficiency.mockReturnValue(queryResult({ data: [] }));
    mockUseQuotaInfo.mockReturnValue(
      queryResult({ data: { available: false } }),
    );

    render(<PopoverView />);
    expect(screen.getByText("Quota unavailable")).toBeInTheDocument();
  });

  it("renders quota bars when available", () => {
    mockUseQuickStats.mockReturnValue(
      queryResult({
        data: {
          todayTokens: 50_000,
          todayCost: 5.25,
          todaySessions: 3,
          todayMessages: 10,
          totalCost: 100.0,
        },
      }),
    );
    mockUseDailyStats.mockReturnValue(
      queryResult({
        data: [
          { date: "2026-02-20", tokensByModel: {}, totalTokens: 50000, totalCost: 5.25 },
        ],
      }),
    );
    mockUseCacheEfficiency.mockReturnValue(queryResult({ data: [] }));
    mockUseQuotaInfo.mockReturnValue(
      queryResult({
        data: {
          available: true,
          quotas: [
            { label: "Session (5h)", pct: 8, reset: "02/22 08:00" },
            { label: "Weekly (all)", pct: 25, reset: "02/27 10:00" },
            { label: "Weekly (Sonnet)", pct: 27, reset: "02/25 11:00" },
          ],
        },
      }),
    );

    render(<PopoverView />);
    expect(screen.getByText("QUOTA")).toBeInTheDocument();
    expect(screen.getByText("Session (5h)")).toBeInTheDocument();
    expect(screen.getByText("8%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    expect(screen.getByText("27%")).toBeInTheDocument();
    expect(screen.queryByText("Quota unavailable")).not.toBeInTheDocument();
  });

  it("does not render quota section in empty state", () => {
    mockUseQuickStats.mockReturnValue(
      queryResult({
        data: {
          todayTokens: 0,
          todayCost: 0,
          todaySessions: 0,
          todayMessages: 0,
          totalCost: 0,
        },
      }),
    );
    mockUseDailyStats.mockReturnValue(queryResult({ data: [] }));
    mockUseCacheEfficiency.mockReturnValue(queryResult({ data: [] }));
    mockUseQuotaInfo.mockReturnValue(
      queryResult({ data: { available: false } }),
    );

    render(<PopoverView />);
    expect(screen.getByText("No usage data yet")).toBeInTheDocument();
    expect(screen.queryByText("QUOTA")).not.toBeInTheDocument();
    expect(screen.queryByText("Quota unavailable")).not.toBeInTheDocument();
  });

  it("always renders header and footer", () => {
    mockUseQuickStats.mockReturnValue(queryResult({ isLoading: true }));
    mockUseDailyStats.mockReturnValue(queryResult({ isLoading: true }));
    mockUseCacheEfficiency.mockReturnValue(queryResult({ isLoading: true }));
    mockUseQuotaInfo.mockReturnValue(queryResult({ isLoading: true }));

    render(<PopoverView />);
    expect(screen.getByText("CC Menubar")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /open dashboard/i }),
    ).toBeInTheDocument();
  });
});
