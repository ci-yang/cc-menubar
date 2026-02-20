import { formatCost } from "@/lib/format";

interface HeroCostProps {
  cost: number;
}

export function HeroCost({ cost }: HeroCostProps) {
  return (
    <div className="flex w-full flex-col items-center pt-1.5 pb-0.5">
      <span className="text-[32px] leading-tight font-bold tabular-nums text-foreground">
        {formatCost(cost)}
      </span>
      <span className="text-[13px] text-muted-foreground">Today's Cost</span>
    </div>
  );
}
