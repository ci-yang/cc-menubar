import { Card, CardContent } from "@/components/ui/card";
import { useQuickStats } from "@/hooks/useQuickStats";
import { formatTokens, formatCost } from "@/lib/format";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string;
  className?: string;
}

function KpiCard({ label, value, className }: KpiCardProps) {
  return (
    <Card className={cn("gap-2 py-3", className)}>
      <CardContent className="px-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}

export function QuickStatsRow() {
  const { data, isLoading, isError } = useQuickStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="gap-2 py-3">
            <CardContent className="px-4">
              <div className="h-3 w-16 animate-pulse rounded bg-muted" />
              <div className="mt-2 h-5 w-20 animate-pulse rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return null;
  }

  return (
    <div className="grid grid-cols-4 gap-3">
      <KpiCard label="Today Tokens" value={formatTokens(data.todayTokens)} />
      <KpiCard label="Today Cost" value={formatCost(data.todayCost)} />
      <KpiCard label="Today Sessions" value={String(data.todaySessions)} />
      <KpiCard label="Total Cost" value={formatCost(data.totalCost)} />
    </div>
  );
}
