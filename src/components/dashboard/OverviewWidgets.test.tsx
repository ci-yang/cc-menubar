import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock hooks before importing components
const mockUseDailyStats = vi.fn();
const mockUseModelUsage = vi.fn();
const mockUseQuickStats = vi.fn();

vi.mock("@/hooks/useDailyStats", () => ({
  useDailyStats: () => mockUseDailyStats(),
}));
vi.mock("@/hooks/useDashboard", () => ({
  useModelUsage: () => mockUseModelUsage(),
  useSettings: () => queryResult({}),
  useSaveSettings: () => ({ mutate: vi.fn() }),
  useWeeklyHeatmap: vi.fn(),
  useSessionOverview: vi.fn(),
}));
vi.mock("@/hooks/useQuickStats", () => ({
  useQuickStats: () => mockUseQuickStats(),
}));

import { TokenTrend } from "./TokenTrend";
import { ModelDistribution } from "./ModelDistribution";
import { CostTracker } from "./CostTracker";
import { QuickStatsRow } from "./QuickStatsRow";

function queryResult(overrides: Record<string, unknown>) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    ...overrides,
  };
}

describe("Overview Tab Widgets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseDailyStats.mockReturnValue(queryResult({}));
    mockUseModelUsage.mockReturnValue(queryResult({}));
    mockUseQuickStats.mockReturnValue(queryResult({}));
  });

  // --- TokenTrend ---
  describe("TokenTrend", () => {
    it("renders loading spinner", () => {
      mockUseDailyStats.mockReturnValue(queryResult({ isLoading: true }));
      const { container } = render(<TokenTrend />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("renders title and time range toggles", () => {
      mockUseDailyStats.mockReturnValue(queryResult({ data: [] }));
      render(<TokenTrend />);
      expect(screen.getByText("Token Trend")).toBeInTheDocument();
      expect(screen.getByText("7d")).toBeInTheDocument();
      expect(screen.getByText("30d")).toBeInTheDocument();
      expect(screen.getByText("All")).toBeInTheDocument();
    });
  });

  // --- ModelDistribution ---
  describe("ModelDistribution", () => {
    it("renders loading spinner", () => {
      mockUseModelUsage.mockReturnValue(queryResult({ isLoading: true }));
      const { container } = render(<ModelDistribution />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("renders empty state when no data", () => {
      mockUseModelUsage.mockReturnValue(queryResult({ data: [] }));
      render(<ModelDistribution />);
      expect(screen.getByText("No usage data")).toBeInTheDocument();
    });

    it("renders table headers and Total row with data", () => {
      mockUseModelUsage.mockReturnValue(
        queryResult({
          data: [
            {
              modelName: "claude-opus-4-6",
              inputTokens: 1000,
              outputTokens: 2000,
              cacheReadTokens: 0,
              cacheCreationTokens: 0,
              cost: 5.0,
              percentage: 100,
            },
          ],
        }),
      );
      render(<ModelDistribution />);
      expect(screen.getByText("Model Distribution")).toBeInTheDocument();
      expect(screen.getByText("Model")).toBeInTheDocument();
      expect(screen.getByText("Cost")).toBeInTheDocument();
      expect(screen.getByText("Total")).toBeInTheDocument();
    });
  });

  // --- CostTracker ---
  describe("CostTracker", () => {
    it("renders loading spinner", () => {
      mockUseDailyStats.mockReturnValue(queryResult({ isLoading: true }));
      const { container } = render(<CostTracker />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("renders title and KPI labels with data", () => {
      mockUseDailyStats.mockReturnValue(
        queryResult({
          data: [
            { date: "2026-02-20", tokensByModel: {}, totalTokens: 1000, totalCost: 1.5 },
          ],
        }),
      );
      render(<CostTracker />);
      expect(screen.getByText("Cost Tracker")).toBeInTheDocument();
      expect(screen.getByText("Cumulative")).toBeInTheDocument();
      expect(screen.getByText("Daily Avg")).toBeInTheDocument();
      expect(screen.getByText("Month Est.")).toBeInTheDocument();
    });
  });

  // --- QuickStatsRow ---
  describe("QuickStatsRow", () => {
    it("renders loading skeleton", () => {
      mockUseQuickStats.mockReturnValue(queryResult({ isLoading: true }));
      const { container } = render(<QuickStatsRow />);
      expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    });

    it("returns null on error", () => {
      mockUseQuickStats.mockReturnValue(queryResult({ isError: true }));
      const { container } = render(<QuickStatsRow />);
      expect(container.innerHTML).toBe("");
    });

    it("renders KPI cards with data", () => {
      mockUseQuickStats.mockReturnValue(
        queryResult({
          data: {
            todayTokens: 50000,
            todayCost: 5.25,
            todaySessions: 3,
            totalCost: 100.0,
          },
        }),
      );
      render(<QuickStatsRow />);
      expect(screen.getByText("Today Tokens")).toBeInTheDocument();
      expect(screen.getByText("Today Cost")).toBeInTheDocument();
      expect(screen.getByText("Today Sessions")).toBeInTheDocument();
      expect(screen.getByText("Total Cost")).toBeInTheDocument();
    });
  });
});
