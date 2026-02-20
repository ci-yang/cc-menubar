import { invoke } from "@tauri-apps/api/core";
import type {
  QuickStats,
  DailyStatsEntry,
  ModelUsageEntry,
  SessionOverview,
  CacheEfficiency,
  QuotaInfo,
} from "@/types/stats";
import type { WeeklyHeatmapEntry, SettingsConfig } from "@/types/dashboard";

export async function getQuickStats(): Promise<QuickStats> {
  return invoke<QuickStats>("get_quick_stats");
}

export async function getDailyStats(days: number): Promise<DailyStatsEntry[]> {
  return invoke<DailyStatsEntry[]>("get_daily_stats", { days });
}

export async function getModelUsage(): Promise<ModelUsageEntry[]> {
  return invoke<ModelUsageEntry[]>("get_model_usage");
}

export async function getSessionOverview(): Promise<SessionOverview> {
  return invoke<SessionOverview>("get_session_overview");
}

export async function getCacheEfficiency(): Promise<CacheEfficiency[]> {
  return invoke<CacheEfficiency[]>("get_cache_efficiency");
}

export async function getQuotaInfo(): Promise<QuotaInfo> {
  return invoke<QuotaInfo>("get_quota_info");
}

export async function getWeeklyHeatmap(): Promise<WeeklyHeatmapEntry[]> {
  return invoke<WeeklyHeatmapEntry[]>("get_weekly_heatmap");
}

export async function getSettings(): Promise<SettingsConfig> {
  return invoke<SettingsConfig>("get_settings");
}

export async function saveSettings(config: SettingsConfig): Promise<void> {
  return invoke<void>("save_settings", { config });
}
