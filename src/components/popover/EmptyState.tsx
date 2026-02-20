import { Activity } from "lucide-react";

export function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2">
      <Activity className="h-10 w-10 text-muted-foreground" />
      <span className="text-base font-medium text-foreground">
        No usage data yet
      </span>
      <span className="w-[280px] text-center text-[13px] text-muted-foreground">
        Start using Claude Code and your stats will appear here.
      </span>
    </div>
  );
}
