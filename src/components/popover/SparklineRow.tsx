import {
  Line,
  Area,
  ComposedChart,
  ResponsiveContainer,
} from "recharts";

interface SparklineRowProps {
  dailyCosts: number[];
  cacheRatio: number;
}

export function SparklineRow({ dailyCosts, cacheRatio }: SparklineRowProps) {
  const chartData = dailyCosts.map((cost, i) => ({ day: i, cost }));
  const cachePercent = Math.round(cacheRatio * 100);
  const barWidth = Math.round(cacheRatio * 80);

  return (
    <div className="flex w-full items-center gap-4">
      {/* Sparkline section */}
      <div className="flex flex-1 flex-col items-center gap-1">
        <span className="w-full text-center text-xs text-muted-foreground">
          7-Day Trend
        </span>
        <div className="h-9 w-full">
          {dailyCosts.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData}>
                <defs>
                  <linearGradient
                    id="sparkFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0.1}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--chart-1)"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="cost"
                  fill="url(#sparkFill)"
                  stroke="none"
                />
                <Line
                  type="monotone"
                  dataKey="cost"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center">
              <div className="h-px w-full border-t border-dashed border-muted-foreground" />
            </div>
          )}
        </div>
      </div>

      {/* Cache section */}
      <div className="flex w-[120px] flex-col items-center gap-1">
        <span className="text-xs text-muted-foreground">Cache</span>
        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-chart-1"
            style={{ width: `${barWidth}px` }}
          />
        </div>
        <span className="text-[13px] font-medium text-foreground">
          {cachePercent}%
        </span>
      </div>
    </div>
  );
}
