import { useQuery } from "@tanstack/react-query";
import { getCacheEfficiency } from "@/lib/tauri";
import type { CacheEfficiency } from "@/types/stats";

export function useCacheEfficiency() {
  return useQuery<CacheEfficiency[]>({
    queryKey: ["cacheEfficiency"],
    queryFn: getCacheEfficiency,
    staleTime: 30_000,
    retry: 2,
  });
}
