import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// Mock hooks before importing components
const mockUseWeeklyHeatmap = vi.fn();
const mockUseDailyStats = vi.fn();
const mockUseCacheEfficiency = vi.fn();
const mockUseSessionOverview = vi.fn();
const mockUseQuickStats = vi.fn();
const mockUseSettings = vi.fn();
const mockUseQuotaInfo = vi.fn();
const mockUseSaveSettings = vi.fn();

vi.mock("@/hooks/useDailyStats", () => ({
  useDailyStats: () => mockUseDailyStats(),
}));
vi.mock("@/hooks/useDashboard", () => ({
  useModelUsage: vi.fn(() => ({ data: undefined, isLoading: false })),
  useWeeklyHeatmap: () => mockUseWeeklyHeatmap(),
  useSessionOverview: () => mockUseSessionOverview(),
  useSettings: () => mockUseSettings(),
  useSaveSettings: () => ({ mutate: mockUseSaveSettings }),
}));
vi.mock("@/hooks/useQuickStats", () => ({
  useQuickStats: () => mockUseQuickStats(),
}));
vi.mock("@/hooks/useCacheEfficiency", () => ({
  useCacheEfficiency: () => mockUseCacheEfficiency(),
}));
vi.mock("@/hooks/useQuotaInfo", () => ({
  useQuotaInfo: () => mockUseQuotaInfo(),
}));

import { WeeklyActivityHeatmap } from "./WeeklyActivityHeatmap";
import { DailyTrend } from "./DailyTrend";
import { CacheEfficiency } from "./CacheEfficiency";
import { SessionStats } from "./SessionStats";
import { MaxValueGauge } from "./MaxValueGauge";
import { QuotaDashboard } from "./QuotaDashboard";
import { SettingsPage } from "./SettingsPage";

function queryResult(overrides: Record<string, unknown>) {
  return {
    data: undefined,
    isLoading: false,
    isError: false,
    ...overrides,
  };
}

describe("Activity Tab Widgets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseWeeklyHeatmap.mockReturnValue(queryResult({}));
    mockUseDailyStats.mockReturnValue(queryResult({}));
    mockUseCacheEfficiency.mockReturnValue(queryResult({}));
    mockUseSessionOverview.mockReturnValue(queryResult({}));
    mockUseQuickStats.mockReturnValue(queryResult({}));
    mockUseSettings.mockReturnValue(queryResult({}));
    mockUseQuotaInfo.mockReturnValue(queryResult({}));
  });

  // --- WeeklyActivityHeatmap ---
  describe("WeeklyActivityHeatmap", () => {
    it("renders loading spinner", () => {
      mockUseWeeklyHeatmap.mockReturnValue(queryResult({ isLoading: true }));
      const { container } = render(<WeeklyActivityHeatmap />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("renders title with data", () => {
      mockUseWeeklyHeatmap.mockReturnValue(
        queryResult({
          data: [{ day: 0, block: 2, sessions: 3, tokens: 5000 }],
        }),
      );
      render(<WeeklyActivityHeatmap />);
      expect(screen.getByText("Weekly Activity")).toBeInTheDocument();
    });
  });

  // --- DailyTrend ---
  describe("DailyTrend", () => {
    it("renders loading spinner", () => {
      mockUseDailyStats.mockReturnValue(queryResult({ isLoading: true }));
      const { container } = render(<DailyTrend />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("renders title with data", () => {
      mockUseDailyStats.mockReturnValue(
        queryResult({
          data: [{ date: "2026-02-20", tokensByModel: {}, totalTokens: 1000, totalCost: 1.0 }],
        }),
      );
      render(<DailyTrend />);
      expect(screen.getByText("Daily Trend")).toBeInTheDocument();
    });
  });

  // --- CacheEfficiency ---
  describe("CacheEfficiency", () => {
    it("returns null on error", () => {
      mockUseCacheEfficiency.mockReturnValue(queryResult({ isError: true }));
      const { container } = render(<CacheEfficiency />);
      expect(container.innerHTML).toBe("");
    });

    it("renders title with data", () => {
      mockUseCacheEfficiency.mockReturnValue(
        queryResult({
          data: [{ model: "claude-opus-4-6", ratio: 0.8, cacheReadTokens: 800, totalInputTokens: 1000 }],
        }),
      );
      render(<CacheEfficiency />);
      expect(screen.getByText("Cache Efficiency")).toBeInTheDocument();
    });
  });

  // --- SessionStats ---
  describe("SessionStats", () => {
    it("returns null on error", () => {
      mockUseSessionOverview.mockReturnValue(queryResult({ isError: true }));
      const { container } = render(<SessionStats />);
      expect(container.innerHTML).toBe("");
    });

    it("renders KPIs with data", () => {
      mockUseSessionOverview.mockReturnValue(
        queryResult({
          data: {
            totalSessions: 10,
            totalMessages: 50,
            avgMessagesPerSession: 5.0,
            longestSessionMessages: 15,
          },
        }),
      );
      render(<SessionStats />);
      expect(screen.getByText("Session Stats")).toBeInTheDocument();
      expect(screen.getByText("Total Sessions")).toBeInTheDocument();
      expect(screen.getByText("Total Messages")).toBeInTheDocument();
      expect(screen.getByText("Avg Msg/Session")).toBeInTheDocument();
      expect(screen.getByText("Longest Session")).toBeInTheDocument();
    });
  });
});

describe("Quota Tab Widgets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseQuickStats.mockReturnValue(queryResult({}));
    mockUseSettings.mockReturnValue(queryResult({}));
    mockUseQuotaInfo.mockReturnValue(queryResult({}));
  });

  // --- MaxValueGauge ---
  describe("MaxValueGauge", () => {
    it("renders not-configured message for API plan", () => {
      mockUseQuickStats.mockReturnValue(queryResult({ data: { totalCost: 100 } }));
      mockUseSettings.mockReturnValue(queryResult({ data: { plan: "api", startDate: null, networkingEnabled: false } }));
      render(<MaxValueGauge />);
      expect(screen.getByText("ROI gauge is available for Pro/Max plans.")).toBeInTheDocument();
    });

    it("renders gauge with Pro plan data", () => {
      mockUseQuickStats.mockReturnValue(
        queryResult({
          data: { todayTokens: 0, todayCost: 0, todaySessions: 0, todayMessages: 0, totalCost: 100 },
        }),
      );
      mockUseSettings.mockReturnValue(
        queryResult({ data: { plan: "pro", startDate: "2026-01-01", networkingEnabled: false } }),
      );
      render(<MaxValueGauge />);
      expect(screen.getByText("Subscription ROI")).toBeInTheDocument();
      expect(screen.getByText("API Equivalent")).toBeInTheDocument();
      expect(screen.getByText("Subscription")).toBeInTheDocument();
    });
  });

  // --- QuotaDashboard ---
  describe("QuotaDashboard", () => {
    it("renders unavailable state when quota not available", () => {
      mockUseQuotaInfo.mockReturnValue(queryResult({ data: { available: false, quotas: [] } }));
      mockUseSettings.mockReturnValue(queryResult({ data: { plan: "pro" } }));
      render(<QuotaDashboard />);
      expect(screen.getByText("Quota data is currently unavailable.")).toBeInTheDocument();
    });

    it("renders not-configured state when no settings", () => {
      mockUseQuotaInfo.mockReturnValue(queryResult({ data: { available: true, quotas: [] } }));
      mockUseSettings.mockReturnValue(queryResult({ data: undefined }));
      render(<QuotaDashboard />);
      expect(screen.getByText("Quota tracking is not configured yet.")).toBeInTheDocument();
    });
  });
});

describe("Settings Tab Widget", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseSettings.mockReturnValue(queryResult({}));
  });

  // --- SettingsPage ---
  describe("SettingsPage", () => {
    it("renders loading spinner", () => {
      mockUseSettings.mockReturnValue(queryResult({ isLoading: true }));
      const { container } = render(<SettingsPage />);
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("renders all sections with data", () => {
      mockUseSettings.mockReturnValue(
        queryResult({
          data: { plan: "pro", startDate: "2026-01-01", networkingEnabled: false },
        }),
      );
      render(<SettingsPage />);
      expect(screen.getByText("Subscription Plan")).toBeInTheDocument();
      expect(screen.getByText("Networking")).toBeInTheDocument();
      expect(screen.queryByText("API Key")).not.toBeInTheDocument();
      expect(screen.getByText("Pricing Table")).toBeInTheDocument();
      // Plan options
      expect(screen.getByText("Max")).toBeInTheDocument();
      expect(screen.getByText("Pro")).toBeInTheDocument();
      expect(screen.getByText("API")).toBeInTheDocument();
      // Pricing models
      expect(screen.getByText("Opus")).toBeInTheDocument();
      expect(screen.getByText("Sonnet")).toBeInTheDocument();
      expect(screen.getByText("Haiku")).toBeInTheDocument();
    });
  });
});
