import { invoke } from "@tauri-apps/api/core";
import type {
  QuickStats,
  DailyStatsEntry,
  CacheEfficiency,
  QuotaInfo,
} from "@/types/stats";

export async function getQuickStats(): Promise<QuickStats> {
  return invoke<QuickStats>("get_quick_stats");
}

export async function getDailyStats(days: number): Promise<DailyStatsEntry[]> {
  return invoke<DailyStatsEntry[]>("get_daily_stats", { days });
}

export async function getCacheEfficiency(): Promise<CacheEfficiency[]> {
  return invoke<CacheEfficiency[]>("get_cache_efficiency");
}

export async function getQuotaInfo(): Promise<QuotaInfo> {
  return invoke<QuotaInfo>("get_quota_info");
}
