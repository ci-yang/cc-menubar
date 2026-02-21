import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getModelUsage,
  getWeeklyHeatmap,
  getSessionOverview,
  getSettings,
  saveSettings,
} from "@/lib/tauri";
import type { ModelUsageEntry, SessionOverview } from "@/types/stats";
import type { WeeklyHeatmapEntry, SettingsConfig } from "@/types/dashboard";

const DASHBOARD_STALE_TIME = 5 * 60_000; // 5 minutes
const DASHBOARD_REFETCH_INTERVAL = 10 * 60_000; // 10 minutes

export function useModelUsage() {
  return useQuery<ModelUsageEntry[]>({
    queryKey: ["modelUsage"],
    queryFn: getModelUsage,
    staleTime: DASHBOARD_STALE_TIME,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL,
    retry: 2,
  });
}

export function useWeeklyHeatmap() {
  return useQuery<WeeklyHeatmapEntry[]>({
    queryKey: ["weeklyHeatmap"],
    queryFn: getWeeklyHeatmap,
    staleTime: DASHBOARD_STALE_TIME,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL,
    retry: 2,
  });
}

export function useSessionOverview() {
  return useQuery<SessionOverview>({
    queryKey: ["sessionOverview"],
    queryFn: getSessionOverview,
    staleTime: DASHBOARD_STALE_TIME,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL,
    retry: 2,
  });
}

export function useSettings() {
  return useQuery<SettingsConfig>({
    queryKey: ["settings"],
    queryFn: getSettings,
    staleTime: Infinity,
    retry: 2,
  });
}

export function useSaveSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["quotaInfo"] });
    },
  });
}
