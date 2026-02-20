import { AlertCircle } from "lucide-react";

export function ErrorState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2">
      <AlertCircle className="h-10 w-10 text-muted-foreground" />
      <span className="text-base font-medium text-foreground">
        Unable to load stats
      </span>
      <span className="text-[13px] text-muted-foreground">Retrying...</span>
    </div>
  );
}
