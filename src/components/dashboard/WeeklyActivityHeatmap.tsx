import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useWeeklyHeatmap } from "@/hooks/useDashboard";
import { formatTokens } from "@/lib/format";
import { cn } from "@/lib/utils";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const BLOCK_LABELS = [
  "00–04",
  "04–08",
  "08–12",
  "12–16",
  "16–20",
  "20–24",
];

interface CellData {
  sessions: number;
  tokens: number;
}

const INTENSITY_CLASSES = [
  "bg-heatmap-0",
  "bg-heatmap-1",
  "bg-heatmap-2",
  "bg-heatmap-3",
  "bg-heatmap-4",
] as const;

function getIntensity(sessions: number, max: number): number {
  if (sessions === 0 || max === 0) return 0;
  const ratio = sessions / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

interface TooltipData {
  day: string;
  block: string;
  sessions: number;
  tokens: number;
  x: number;
  y: number;
}

export function WeeklyActivityHeatmap() {
  const { data, isLoading } = useWeeklyHeatmap();
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  const { grid, maxSessions } = useMemo(() => {
    // Build 7×6 matrix (day × block)
    const matrix: CellData[][] = Array.from({ length: 6 }, () =>
      Array.from({ length: 7 }, () => ({ sessions: 0, tokens: 0 })),
    );
    let peak = 0;

    if (data) {
      for (const entry of data) {
        if (entry.day >= 0 && entry.day < 7 && entry.block >= 0 && entry.block < 6) {
          matrix[entry.block][entry.day] = {
            sessions: entry.sessions,
            tokens: entry.tokens,
          };
          if (entry.sessions > peak) peak = entry.sessions;
        }
      }
    }

    return { grid: matrix, maxSessions: peak };
  }, [data]);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          Weekly Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[200px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        ) : (
          <div className="relative">
            {/* Day labels (top) */}
            <div className="mb-1 grid grid-cols-[48px_repeat(7,1fr)] gap-1">
              <div />
              {DAY_LABELS.map((day) => (
                <div
                  key={day}
                  className="text-center text-xs text-muted-foreground"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Grid rows: block label + 7 cells */}
            {grid.map((row, blockIdx) => (
              <div
                key={blockIdx}
                className="mb-1 grid grid-cols-[48px_repeat(7,1fr)] gap-1"
              >
                <div className="flex items-center text-[10px] text-muted-foreground">
                  {BLOCK_LABELS[blockIdx]}
                </div>
                {row.map((cell, dayIdx) => (
                  <div
                    key={dayIdx}
                    className={cn(
                      "aspect-square rounded-sm transition-colors",
                      INTENSITY_CLASSES[getIntensity(cell.sessions, maxSessions)],
                    )}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const parent = e.currentTarget.closest("[data-slot=card-content]");
                      const parentRect = parent?.getBoundingClientRect() ?? rect;
                      setTooltip({
                        day: DAY_LABELS[dayIdx],
                        block: BLOCK_LABELS[blockIdx],
                        sessions: cell.sessions,
                        tokens: cell.tokens,
                        x: rect.left - parentRect.left + rect.width / 2,
                        y: rect.top - parentRect.top - 4,
                      });
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            ))}

            {/* Tooltip */}
            {tooltip && (
              <div
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
                style={{ left: tooltip.x, top: tooltip.y }}
              >
                <p className="font-medium">
                  {tooltip.day} {tooltip.block}
                </p>
                <p>Sessions: {tooltip.sessions}</p>
                <p>Tokens: {formatTokens(tooltip.tokens)}</p>
              </div>
            )}

            {/* Legend */}
            <div className="mt-3 flex items-center justify-end gap-1.5">
              <span className="text-[10px] text-muted-foreground">Less</span>
              {INTENSITY_CLASSES.map((cls, i) => (
                <div
                  key={i}
                  className={cn("h-3 w-3 rounded-sm", cls)}
                />
              ))}
              <span className="text-[10px] text-muted-foreground">More</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
