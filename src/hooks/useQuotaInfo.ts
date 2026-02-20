import { useQuery } from "@tanstack/react-query";
import { getQuotaInfo } from "@/lib/tauri";
import type { QuotaInfo } from "@/types/stats";

export function useQuotaInfo() {
  return useQuery<QuotaInfo>({
    queryKey: ["quotaInfo"],
    queryFn: getQuotaInfo,
    staleTime: 30_000,
    retry: 2,
  });
}
