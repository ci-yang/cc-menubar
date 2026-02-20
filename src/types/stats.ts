// TypeScript interfaces matching Rust IPC response structs (camelCase).
// Source: src-tauri/src/models/responses.rs

/** Response for `get_quick_stats` IPC command. */
export interface QuickStats {
  todayTokens: number;
  todayCost: number;
  todaySessions: number;
  todayMessages: number;
  totalCost: number;
}

/** Response entry for `get_daily_stats` IPC command. */
export interface DailyStatsEntry {
  /** Date string in "YYYY-MM-DD" format. */
  date: string;
  /** Token count broken down by model name. */
  tokensByModel: Record<string, number>;
  totalTokens: number;
  totalCost: number;
}

/** Response entry for `get_model_usage` IPC command. */
export interface ModelUsageEntry {
  modelName: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
  cost: number;
  /** Percentage of total cost attributed to this model (0.0–100.0). */
  percentage: number;
}

/** Response for `get_hour_heatmap` IPC command. */
export interface HourHeatmap {
  /** Message counts per hour (index 0 = midnight, 23 = 11 PM). Always 24 elements. */
  hours: number[];
  /** Hour with the highest activity (0–23). */
  peakHour: number;
}

/** Response for `get_session_overview` IPC command. */
export interface SessionOverview {
  totalSessions: number;
  totalMessages: number;
  avgMessagesPerSession: number;
  longestSessionMessages: number;
}

/** Response for `get_quota_info` IPC command. */
export interface QuotaInfo {
  /** Whether quota data is available. */
  available: boolean;
  /** Current session quota usage percentage (0.0–100.0). */
  sessionPct: number;
  /** When the session quota resets (e.g. "2h 15m" or "—"). */
  sessionReset: string;
  /** Weekly all-model quota usage percentage (0.0–100.0). */
  weekAllPct: number;
  /** When the weekly all-model quota resets (e.g. "3d 12h" or "—"). */
  weekAllReset: string;
  /** Weekly Sonnet-specific quota usage percentage (0.0–100.0). */
  weekSonnetPct: number;
  /** When the weekly Sonnet quota resets (e.g. "3d 12h" or "—"). */
  weekSonnetReset: string;
}

/** Response entry for `get_cache_efficiency` IPC command. */
export interface CacheEfficiency {
  model: string;
  /** cache_read_tokens / total_input_tokens (0.0–1.0). */
  ratio: number;
  cacheReadTokens: number;
  totalInputTokens: number;
}
