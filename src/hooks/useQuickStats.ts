import { useQuery } from "@tanstack/react-query";
import { getQuickStats } from "@/lib/tauri";
import type { QuickStats } from "@/types/stats";

export function useQuickStats() {
  return useQuery<QuickStats>({
    queryKey: ["quickStats"],
    queryFn: getQuickStats,
    staleTime: 30_000,
    retry: 2,
  });
}
