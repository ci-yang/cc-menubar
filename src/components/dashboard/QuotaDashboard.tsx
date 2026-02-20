import { useMemo } from "react";
import { PieChart, Pie, Cell } from "recharts";
import {
  ChartContainer,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuotaInfo } from "@/hooks/useQuotaInfo";
import { useSettings } from "@/hooks/useDashboard";
import { cn } from "@/lib/utils";

const chartConfig = {
  used: { label: "Used", color: "var(--chart-2)" },
  remaining: { label: "Remaining", color: "var(--border)" },
} satisfies ChartConfig;

interface QuotaRingData {
  label: string;
  pct: number;
  reset: string;
  color: string;
}

function getQuotaColor(pct: number): string {
  if (pct < 70) return "var(--quota-ok)";
  if (pct < 90) return "var(--quota-warn)";
  return "var(--quota-danger)";
}

export function QuotaDashboard() {
  const { data: quota, isLoading: quotaLoading } = useQuotaInfo();
  const { data: settings, isLoading: settingsLoading } = useSettings();

  const isLoading = quotaLoading || settingsLoading;

  const rings: QuotaRingData[] = useMemo(() => {
    if (!quota) return [];
    return [
      {
        label: "Session",
        pct: quota.sessionPct,
        reset: quota.sessionReset,
        color: getQuotaColor(quota.sessionPct),
      },
      {
        label: "Week (All)",
        pct: quota.weekAllPct,
        reset: quota.weekAllReset,
        color: getQuotaColor(quota.weekAllPct),
      },
      {
        label: "Week (Sonnet)",
        pct: quota.weekSonnetPct,
        reset: quota.weekSonnetReset,
        color: getQuotaColor(quota.weekSonnetPct),
      },
    ];
  }, [quota]);

  // Not configured: no plan selected in settings
  if (!isLoading && !settings) {
    return <NotConfiguredState />;
  }

  // Quota data unavailable
  if (!isLoading && quota && !quota.available) {
    return <UnavailableState />;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Usage Quotas</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[200px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {rings.map((ring) => (
              <QuotaRing key={ring.label} {...ring} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function QuotaRing({ label, pct, reset, color }: QuotaRingData) {
  const data = [
    { name: "used", value: pct },
    { name: "remaining", value: Math.max(0, 100 - pct) },
  ];

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <ChartContainer config={chartConfig} className="h-[100px] w-[100px]">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              cx="50%"
              cy="50%"
              startAngle={90}
              endAngle={-270}
              innerRadius={32}
              outerRadius={44}
              strokeWidth={0}
            >
              <Cell fill={color} />
              <Cell fill="var(--border)" />
            </Pie>
          </PieChart>
        </ChartContainer>
        {/* Center percentage */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className={cn(
              "text-sm font-bold tabular-nums",
              pct >= 90
                ? "text-[var(--quota-danger)]"
                : pct >= 70
                  ? "text-[var(--quota-warn)]"
                  : "text-foreground",
            )}
          >
            {pct.toFixed(0)}%
          </span>
        </div>
      </div>
      <p className="text-xs font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">
        {reset === "—" ? "No data" : `Resets: ${reset}`}
      </p>
    </div>
  );
}

function NotConfiguredState() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Usage Quotas</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3 py-8">
        <p className="text-sm text-muted-foreground">
          Quota tracking is not configured yet.
        </p>
        <p className="text-xs text-muted-foreground">
          Set your subscription plan in the Settings tab to enable quota
          tracking.
        </p>
      </CardContent>
    </Card>
  );
}

function UnavailableState() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Usage Quotas</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3 py-8">
        <p className="text-sm text-muted-foreground">
          Quota data is currently unavailable.
        </p>
        <p className="text-xs text-muted-foreground">
          Pro/Max session quotas are not exposed via public API.
          Usage data will update when available.
        </p>
      </CardContent>
    </Card>
  );
}
