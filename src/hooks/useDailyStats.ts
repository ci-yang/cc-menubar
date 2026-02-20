import { useQuery } from "@tanstack/react-query";
import { getDailyStats } from "@/lib/tauri";
import type { DailyStatsEntry } from "@/types/stats";

export function useDailyStats(days: number) {
  return useQuery<DailyStatsEntry[]>({
    queryKey: ["dailyStats", days],
    queryFn: () => getDailyStats(days),
    staleTime: 30_000,
    retry: 2,
  });
}
