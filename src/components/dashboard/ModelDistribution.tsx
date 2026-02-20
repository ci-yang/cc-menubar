import { useMemo, useState } from "react";
import { Pie, PieChart, Cell, Sector } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useModelUsage } from "@/hooks/useDashboard";
import { formatTokens, formatCost } from "@/lib/format";

const MODEL_COLORS: Record<string, string> = {
  opus: "var(--color-opus)",
  sonnet: "var(--color-sonnet)",
  haiku: "var(--color-haiku)",
};

const chartConfig = {
  opus: { label: "Opus", color: "var(--color-opus)" },
  sonnet: { label: "Sonnet", color: "var(--color-sonnet)" },
  haiku: { label: "Haiku", color: "var(--color-haiku)" },
} satisfies ChartConfig;

function modelFamily(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("opus")) return "opus";
  if (lower.includes("haiku")) return "haiku";
  return "sonnet";
}

interface AggregatedModel {
  family: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  percentage: number;
}

export function ModelDistribution() {
  const { data: modelUsage, isLoading } = useModelUsage();
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  const aggregated = useMemo<AggregatedModel[]>(() => {
    if (!modelUsage) return [];
    const map = new Map<string, AggregatedModel>();
    let totalCost = 0;
    for (const entry of modelUsage) {
      const family = modelFamily(entry.modelName);
      const existing = map.get(family) ?? {
        family,
        inputTokens: 0,
        outputTokens: 0,
        cost: 0,
        percentage: 0,
      };
      existing.inputTokens += entry.inputTokens;
      existing.outputTokens += entry.outputTokens;
      existing.cost += entry.cost;
      map.set(family, existing);
      totalCost += entry.cost;
    }
    // Compute percentages
    for (const entry of map.values()) {
      entry.percentage = totalCost > 0 ? (entry.cost / totalCost) * 100 : 0;
    }
    return Array.from(map.values()).sort((a, b) => b.cost - a.cost);
  }, [modelUsage]);

  const totalCost = useMemo(
    () => aggregated.reduce((sum, m) => sum + m.cost, 0),
    [aggregated],
  );
  const totalInput = useMemo(
    () => aggregated.reduce((sum, m) => sum + m.inputTokens, 0),
    [aggregated],
  );
  const totalOutput = useMemo(
    () => aggregated.reduce((sum, m) => sum + m.outputTokens, 0),
    [aggregated],
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Model Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[200px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!aggregated.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            Model Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No usage data</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">
          Model Distribution
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ChartContainer config={chartConfig} className="mx-auto h-[200px] w-full">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="family" />} />
            <Pie
              data={aggregated}
              dataKey="cost"
              nameKey="family"
              innerRadius={60}
              outerRadius={90}
              paddingAngle={2}
              activeIndex={activeIndex}
              activeShape={(props: PieSectorDataItem) => (
                <Sector {...props} outerRadius={(props.outerRadius ?? 90) + 8} />
              )}
              onMouseEnter={(_, index) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(undefined)}
            >
              {aggregated.map((entry) => (
                <Cell
                  key={entry.family}
                  fill={MODEL_COLORS[entry.family] ?? "var(--chart-3)"}
                />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Model</TableHead>
              <TableHead className="text-right">Input</TableHead>
              <TableHead className="text-right">Output</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">%</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {aggregated.map((entry) => (
              <TableRow key={entry.family}>
                <TableCell className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor:
                        MODEL_COLORS[entry.family] ?? "var(--chart-3)",
                    }}
                  />
                  {chartConfig[entry.family as keyof typeof chartConfig]?.label ??
                    entry.family}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatTokens(entry.inputTokens)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatTokens(entry.outputTokens)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCost(entry.cost)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {entry.percentage.toFixed(1)}%
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="font-semibold">
              <TableCell>Total</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatTokens(totalInput)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatTokens(totalOutput)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatCost(totalCost)}
              </TableCell>
              <TableCell className="text-right tabular-nums">100.0%</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
