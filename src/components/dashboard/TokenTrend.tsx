import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDailyStats } from "@/hooks/useDailyStats";
import type { TimeRange } from "@/types/dashboard";

const RANGE_DAYS: Record<TimeRange, number> = {
  "7d": 7,
  "30d": 30,
  all: 365,
};

const chartConfig = {
  opus: { label: "Opus", color: "var(--color-opus)" },
  sonnet: { label: "Sonnet", color: "var(--color-sonnet)" },
  haiku: { label: "Haiku", color: "var(--color-haiku)" },
} satisfies ChartConfig;

/** Classify a model name into a model family key. */
function modelFamily(name: string): "opus" | "sonnet" | "haiku" {
  const lower = name.toLowerCase();
  if (lower.includes("opus")) return "opus";
  if (lower.includes("haiku")) return "haiku";
  return "sonnet";
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatTokensShort(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

export function TokenTrend() {
  const [range, setRange] = useState<TimeRange>("7d");
  const { data: dailyStats, isLoading } = useDailyStats(RANGE_DAYS[range]);

  const chartData = useMemo(() => {
    if (!dailyStats) return [];
    return dailyStats.map((entry) => {
      const byFamily: Record<string, number> = { opus: 0, sonnet: 0, haiku: 0 };
      for (const [model, tokens] of Object.entries(entry.tokensByModel)) {
        byFamily[modelFamily(model)] += tokens;
      }
      return { date: entry.date, ...byFamily };
    });
  }, [dailyStats]);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">Token Trend</CardTitle>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={range}
          onValueChange={(v) => v && setRange(v as TimeRange)}
        >
          <ToggleGroupItem value="7d" className="h-7 px-2.5 text-xs">
            7d
          </ToggleGroupItem>
          <ToggleGroupItem value="30d" className="h-7 px-2.5 text-xs">
            30d
          </ToggleGroupItem>
          <ToggleGroupItem value="all" className="h-7 px-2.5 text-xs">
            All
          </ToggleGroupItem>
        </ToggleGroup>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[200px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <AreaChart data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickFormatter={formatTokensShort}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <ChartTooltip
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Area
                type="monotone"
                dataKey="haiku"
                stackId="tokens"
                fill="var(--color-haiku)"
                stroke="var(--color-haiku)"
                fillOpacity={0.4}
              />
              <Area
                type="monotone"
                dataKey="sonnet"
                stackId="tokens"
                fill="var(--color-sonnet)"
                stroke="var(--color-sonnet)"
                fillOpacity={0.4}
              />
              <Area
                type="monotone"
                dataKey="opus"
                stackId="tokens"
                fill="var(--color-opus)"
                stroke="var(--color-opus)"
                fillOpacity={0.4}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
