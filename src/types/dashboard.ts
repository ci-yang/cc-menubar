// TypeScript interfaces matching Rust IPC response structs for dashboard.
// Source: src-tauri/src/models/responses.rs

/** Subscription plan type. Matches Rust PlanType enum (lowercase serialization). */
export type PlanType = "max" | "pro" | "api";

/** Response entry for `get_weekly_heatmap` IPC command. */
export interface WeeklyHeatmapEntry {
  /** Day of week (0 = Monday, 6 = Sunday). */
  day: number;
  /** 4-hour time block (0 = 00:00–04:00, 5 = 20:00–24:00). */
  block: number;
  /** Number of sessions in this cell. */
  sessions: number;
  /** Total tokens consumed in this cell. */
  tokens: number;
}

/** User settings persisted to app_data_dir/config.json. */
export interface SettingsConfig {
  /** Subscription plan type. */
  plan: PlanType;
  /** Billing cycle start date in "YYYY-MM-DD" format, or null if not set. */
  startDate: string | null;
  /** Whether networking is enabled for quota API calls. */
  networkingEnabled: boolean;
}

/** Time range filter for chart components. */
export type TimeRange = "7d" | "30d" | "all";

/** Dashboard tab identifiers. */
export type DashboardTab = "overview" | "activity" | "quota" | "settings";
