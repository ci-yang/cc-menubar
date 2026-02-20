import { useMemo, useState } from "react";
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDailyStats } from "@/hooks/useDailyStats";
import { formatCost } from "@/lib/format";
import type { TimeRange } from "@/types/dashboard";

const RANGE_DAYS: Record<TimeRange, number> = {
  "7d": 7,
  "30d": 30,
  all: 365,
};

const chartConfig = {
  cost: { label: "Daily Cost", color: "var(--chart-1)" },
} satisfies ChartConfig;

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function CostTracker() {
  const [range, setRange] = useState<TimeRange>("7d");
  const { data: dailyStats, isLoading } = useDailyStats(RANGE_DAYS[range]);

  const chartData = useMemo(() => {
    if (!dailyStats) return [];
    return dailyStats.map((entry) => ({
      date: entry.date,
      cost: entry.totalCost,
    }));
  }, [dailyStats]);

  const kpis = useMemo(() => {
    if (!chartData.length) return { cumulative: 0, daily: 0, projected: 0 };
    const cumulative = chartData.reduce((sum, d) => sum + d.cost, 0);
    const daily = cumulative / chartData.length;
    const now = new Date();
    const daysInMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
    ).getDate();
    const projected = daily * daysInMonth;
    return { cumulative, daily, projected };
  }, [chartData]);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">Cost Tracker</CardTitle>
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
      <CardContent className="flex flex-col gap-4">
        {isLoading ? (
          <div className="flex h-[200px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <LineChart data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickFormatter={(v: number) => `$${v.toFixed(0)}`}
                tickLine={false}
                axisLine={false}
                width={40}
              />
              <ChartTooltip
                content={<ChartTooltipContent indicator="line" />}
              />
              <Line
                type="monotone"
                dataKey="cost"
                stroke="var(--color-cost)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        )}

        <div className="grid grid-cols-3 gap-3">
          <KpiMini label="Cumulative" value={formatCost(kpis.cumulative)} />
          <KpiMini label="Daily Avg" value={formatCost(kpis.daily)} />
          <KpiMini label="Month Est." value={formatCost(kpis.projected)} />
        </div>
      </CardContent>
    </Card>
  );
}

function KpiMini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-base font-semibold tabular-nums">{value}</p>
    </div>
  );
}
