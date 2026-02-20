import { cn } from "@/lib/utils";
import { formatTimeAgo } from "@/lib/format";

interface PopoverHeaderProps {
  lastUpdated: Date | null;
  isUpdating?: boolean;
}

export function PopoverHeader({ lastUpdated, isUpdating }: PopoverHeaderProps) {
  return (
    <div className="flex w-full items-center justify-between">
      <div className="flex items-center gap-1.5">
        <div
          className={cn(
            "h-2 w-2 rounded-full bg-chart-1",
            isUpdating && "animate-pulse",
          )}
        />
        <span className="text-[13px] font-semibold text-foreground">
          CC Menubar
        </span>
      </div>
      <span className="text-xs text-muted-foreground">
        {isUpdating ? "Updating..." : `Updated ${formatTimeAgo(lastUpdated)}`}
      </span>
    </div>
  );
}
