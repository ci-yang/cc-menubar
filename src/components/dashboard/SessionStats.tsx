import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSessionOverview } from "@/hooks/useDashboard";
import { formatTokens } from "@/lib/format";

interface KpiProps {
  label: string;
  value: string;
}

function Kpi({ label, value }: KpiProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-base font-semibold tabular-nums">{value}</span>
    </div>
  );
}

export function SessionStats() {
  const { data, isLoading, isError } = useSessionOverview();

  if (isError) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Session Stats</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[100px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        ) : data ? (
          <div className="grid grid-cols-2 gap-4">
            <Kpi label="Total Sessions" value={String(data.totalSessions)} />
            <Kpi label="Total Messages" value={formatTokens(data.totalMessages)} />
            <Kpi
              label="Avg Msg/Session"
              value={data.avgMessagesPerSession.toFixed(1)}
            />
            <Kpi
              label="Longest Session"
              value={`${data.longestSessionMessages} msgs`}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
