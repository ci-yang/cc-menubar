import { formatTokens, formatCost } from "@/lib/format";

interface UsageRow {
  label: string;
  tokens: number;
  cost: number;
}

interface UsageTableProps {
  rows: UsageRow[];
  resetDays?: number;
}

export function UsageTable({ rows, resetDays }: UsageTableProps) {
  return (
    <div className="flex w-full flex-col items-center">
      <div className="flex w-full max-w-[400px] flex-col">
        {/* Table header */}
        <div className="flex w-full items-center border-b border-border pb-1">
          <span className="flex-1 text-center text-[11px] font-semibold text-muted-foreground" />
          <span className="w-[90px] text-center text-[11px] font-semibold text-muted-foreground">
            TOKENS
          </span>
          <span className="w-[80px] text-center text-[11px] font-semibold text-muted-foreground">
            COST
          </span>
        </div>

        {/* Data rows */}
        {rows.map((row) => (
          <div key={row.label} className="flex w-full items-center py-[5px]">
            <span className="flex-1 text-center text-[13px] text-foreground">
              {row.label}
            </span>
            <span className="w-[90px] text-center text-[13px] font-medium tabular-nums text-foreground">
              {formatTokens(row.tokens)}
            </span>
            <span className="w-[80px] text-center text-[13px] font-medium tabular-nums text-foreground">
              {formatCost(row.cost)}
            </span>
          </div>
        ))}

        {/* Reset info */}
        {resetDays !== undefined && (
          <span className="w-full text-center text-xs text-muted-foreground">
            Resets in {resetDays} days
          </span>
        )}
      </div>
    </div>
  );
}
