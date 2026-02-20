import { cn } from "@/lib/utils";

interface QuotaBarRowProps {
  label: string;
  pct: number;
  reset: string;
}

/** Determine bar fill color based on usage percentage threshold. */
function barColor(pct: number): string {
  if (pct > 95) return "bg-destructive";
  if (pct >= 80) return "bg-warning";
  return "bg-chart-1";
}

export function QuotaBarRow({ label, pct, reset }: QuotaBarRowProps) {
  const clampedPct = Math.min(100, Math.max(0, pct));

  return (
    <div className="flex w-full items-center gap-2" title={`Resets ${reset}`}>
      {/* Label: 60px fixed width */}
      <span className="w-[60px] text-xs text-muted-foreground">{label}</span>

      {/* Track: flex-1, 4px height, rounded */}
      <div className="flex-1 h-1 rounded-sm bg-secondary">
        {/* Fill: percentage width with color transition */}
        <div
          className={cn(
            "h-full rounded-sm transition-[width] duration-300 ease-out",
            "transition-colors duration-200",
            barColor(clampedPct),
          )}
          style={{ width: `${clampedPct}%` }}
        />
      </div>

      {/* Percentage: 36px right-aligned */}
      <span className="w-9 text-right text-[13px] font-medium tabular-nums text-foreground">
        {Math.round(pct)}%
      </span>
    </div>
  );
}
