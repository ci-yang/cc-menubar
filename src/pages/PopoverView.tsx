import { useQuickStats } from "@/hooks/useQuickStats";
import { useDailyStats } from "@/hooks/useDailyStats";
import { useCacheEfficiency } from "@/hooks/useCacheEfficiency";
import { useQuotaInfo } from "@/hooks/useQuotaInfo";
import { useStatsUpdated } from "@/hooks/useStatsUpdated";
import { PopoverHeader } from "@/components/popover/PopoverHeader";
import { HeroCost } from "@/components/popover/HeroCost";
import { UsageTable } from "@/components/popover/UsageTable";
import { QuotaSection } from "@/components/popover/QuotaSection";
import { QuotaUnavailable } from "@/components/popover/QuotaUnavailable";
import { SparklineRow } from "@/components/popover/SparklineRow";
import { PopoverFooter } from "@/components/popover/PopoverFooter";
import { EmptyState } from "@/components/popover/EmptyState";
import { LoadingState } from "@/components/popover/LoadingState";
import { ErrorState } from "@/components/popover/ErrorState";
import { Separator } from "@/components/ui/separator";
import type { DailyStatsEntry } from "@/types/stats";

/** Sum daily stats for a given range of entries. */
function sumStats(entries: DailyStatsEntry[]) {
  let tokens = 0;
  let cost = 0;
  for (const e of entries) {
    tokens += e.totalTokens;
    cost += e.totalCost;
  }
  return { tokens, cost };
}

/** Calculate days until end of current month. */
function daysUntilReset(): number {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return lastDay.getDate() - now.getDate();
}

/** Check if all stats are zero (new user). */
function isEmpty(todayTokens: number, todayCost: number, total: number) {
  return todayTokens === 0 && todayCost === 0 && total === 0;
}

export default function PopoverView() {
  useStatsUpdated();

  const quickStats = useQuickStats();
  const dailyStats = useDailyStats(31);
  const cacheEfficiency = useCacheEfficiency();
  const quotaInfo = useQuotaInfo();

  const isLoading =
    quickStats.isLoading || dailyStats.isLoading || cacheEfficiency.isLoading;
  const isError =
    quickStats.isError && dailyStats.isError && cacheEfficiency.isError;
  const isFetching = quickStats.isFetching;

  // Derive data from queries
  const qs = quickStats.data;
  const daily = dailyStats.data ?? [];

  // Weekly = last 7 entries
  const weekEntries = daily.slice(-7);
  const weekSum = sumStats(weekEntries);

  // Period = all entries (up to 31 days / current month)
  const periodSum = sumStats(daily);

  // Cache: aggregate ratio from all models
  const cacheData = cacheEfficiency.data ?? [];
  const totalCacheRead = cacheData.reduce((s, c) => s + c.cacheReadTokens, 0);
  const totalInput = cacheData.reduce((s, c) => s + c.totalInputTokens, 0);
  const cacheRatio = totalInput > 0 ? totalCacheRead / totalInput : 0;

  // Daily costs for sparkline (last 7 days)
  const dailyCosts = weekEntries.map((e) => e.totalCost);

  const dataIsEmpty =
    qs && isEmpty(qs.todayTokens, qs.todayCost, periodSum.tokens);

  return (
    <main className="flex h-[440px] w-[480px] flex-col gap-2 bg-background p-3 px-4 text-foreground">
      {/* Header — always visible */}
      <PopoverHeader lastUpdated={qs ? new Date() : null} isUpdating={isFetching} />

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState />
      ) : dataIsEmpty ? (
        <>
          <Separator />
          <EmptyState />
          <Separator />
        </>
      ) : (
        <>
          {/* Loaded state */}
          <HeroCost cost={qs?.todayCost ?? 0} />
          <Separator />
          <UsageTable
            rows={[
              {
                label: "Today",
                tokens: qs?.todayTokens ?? 0,
                cost: qs?.todayCost ?? 0,
              },
              { label: "Week", tokens: weekSum.tokens, cost: weekSum.cost },
              {
                label: "Period",
                tokens: periodSum.tokens,
                cost: periodSum.cost,
              },
            ]}
            resetDays={daysUntilReset()}
          />
          <Separator />
          {quotaInfo.data?.available ? (
            <QuotaSection quota={quotaInfo.data} />
          ) : (
            <QuotaUnavailable />
          )}
          <Separator />
          <SparklineRow dailyCosts={dailyCosts} cacheRatio={cacheRatio} />
        </>
      )}

      {/* Footer — always visible */}
      <Separator />
      <PopoverFooter />
    </main>
  );
}
