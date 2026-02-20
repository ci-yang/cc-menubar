import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useCacheEfficiency } from "@/hooks/useCacheEfficiency";
import { cn } from "@/lib/utils";

const MODEL_COLORS: Record<string, string> = {
  opus: "[&_[data-slot=progress-indicator]]:bg-[var(--color-opus)]",
  sonnet: "[&_[data-slot=progress-indicator]]:bg-[var(--color-sonnet)]",
  haiku: "[&_[data-slot=progress-indicator]]:bg-[var(--color-haiku)]",
};

const DOT_COLORS: Record<string, string> = {
  opus: "bg-[var(--color-opus)]",
  sonnet: "bg-[var(--color-sonnet)]",
  haiku: "bg-[var(--color-haiku)]",
};

function modelFamily(name: string): string {
  const lower = name.toLowerCase();
  if (lower.includes("opus")) return "opus";
  if (lower.includes("haiku")) return "haiku";
  return "sonnet";
}

export function CacheEfficiency() {
  const { data, isLoading, isError } = useCacheEfficiency();

  if (isError || (!isLoading && !data?.length)) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Cache Efficiency</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[100px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {data?.map((entry) => {
              const family = modelFamily(entry.model);
              const pct = Math.round(entry.ratio * 100);
              return (
                <div key={entry.model} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "inline-block h-2 w-2 rounded-full",
                          DOT_COLORS[family] ?? DOT_COLORS.sonnet,
                        )}
                      />
                      <span className="text-muted-foreground">
                        {entry.model}
                      </span>
                    </div>
                    <span className="tabular-nums font-medium">{pct}%</span>
                  </div>
                  <Progress
                    value={pct}
                    className={cn(
                      "h-2",
                      MODEL_COLORS[family] ?? MODEL_COLORS.sonnet,
                    )}
                  />
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
