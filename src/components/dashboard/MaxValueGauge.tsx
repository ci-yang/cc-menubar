import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuickStats } from "@/hooks/useQuickStats";
import { useSettings } from "@/hooks/useDashboard";
import { formatCost } from "@/lib/format";
import { cn } from "@/lib/utils";

const PLAN_COST: Record<string, number> = {
  max: 200,
  pro: 20,
};

// SVG constants for the half-circle gauge
const CX = 100;
const CY = 100;
const R = 80;
const STROKE_WIDTH = 12;
const START_ANGLE = 180; // left
const END_ANGLE = 0; // right

// Gauge zones: [startPct, endPct, cssVar]
const ZONES: [number, number, string][] = [
  [0, 100, "var(--gauge-red)"],
  [100, 150, "var(--gauge-yellow)"],
  [150, 300, "var(--gauge-green)"],
  [300, 500, "var(--gauge-purple)"],
];

/** Convert a percentage (0–max) to an angle on the half-circle (180° → 0°). */
function pctToAngle(pct: number, maxPct: number): number {
  const clamped = Math.max(0, Math.min(pct, maxPct));
  return START_ANGLE - (clamped / maxPct) * (START_ANGLE - END_ANGLE);
}

/** Convert an angle (degrees) to a point on the arc. */
function angleToPoint(angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + R * Math.cos(rad),
    y: CY - R * Math.sin(rad),
  };
}

/** Create an SVG arc path from startAngle to endAngle (degrees). */
function arcPath(startDeg: number, endDeg: number): string {
  const start = angleToPoint(startDeg);
  const end = angleToPoint(endDeg);
  // large-arc flag: 1 if arc > 180°
  const sweep = startDeg - endDeg;
  const largeArc = Math.abs(sweep) > 180 ? 1 : 0;
  // sweep-flag: 1 for clockwise (going from left to right on top half)
  return `M ${start.x} ${start.y} A ${R} ${R} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function getStatusText(roiPct: number): { label: string; className: string } {
  if (roiPct < 100) {
    return { label: "Below Value", className: "text-[var(--gauge-red)]" };
  }
  if (roiPct < 150) {
    return { label: "Near Breakeven", className: "text-[var(--gauge-yellow)]" };
  }
  if (roiPct < 300) {
    return { label: "Good Value", className: "text-[var(--gauge-green)]" };
  }
  return { label: "Excellent ROI", className: "text-[var(--gauge-purple)]" };
}

export function MaxValueGauge() {
  const { data: stats, isLoading: statsLoading } = useQuickStats();
  const { data: settings, isLoading: settingsLoading } = useSettings();

  const isLoading = statsLoading || settingsLoading;

  const gauge = useMemo(() => {
    if (!stats || !settings) return null;

    const subCost = PLAN_COST[settings.plan];
    if (!subCost) return null; // API plan has no fixed cost

    const apiEquivalent = stats.totalCost;
    const roiPct = subCost > 0 ? (apiEquivalent / subCost) * 100 : 0;
    const maxPct = Math.max(500, roiPct + 50); // dynamic ceiling

    return { apiEquivalent, subCost, roiPct, maxPct };
  }, [stats, settings]);

  // Not configured state: API plan or no settings
  if (!isLoading && (!settings || settings.plan === "api")) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Subscription ROI
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 py-8">
          <p className="text-sm text-muted-foreground">
            ROI gauge is available for Pro/Max plans.
          </p>
          <p className="text-xs text-muted-foreground">
            Switch to a Pro or Max plan in Settings to see your ROI.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Subscription ROI</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        {isLoading || !gauge ? (
          <div className="flex h-[140px] items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          </div>
        ) : (
          <>
            <svg
              viewBox="0 0 200 120"
              className="w-full max-w-[280px]"
              role="img"
              aria-label={`ROI gauge: ${gauge.roiPct.toFixed(0)}%`}
            >
              {/* Background arc (track) */}
              <path
                d={arcPath(START_ANGLE, END_ANGLE)}
                fill="none"
                stroke="var(--border)"
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
              />

              {/* Color zone arcs */}
              {ZONES.map(([startPct, endPct, color], i) => {
                const clampedStart = Math.min(startPct, gauge.maxPct);
                const clampedEnd = Math.min(endPct, gauge.maxPct);
                if (clampedStart >= clampedEnd) return null;
                const a1 = pctToAngle(clampedStart, gauge.maxPct);
                const a2 = pctToAngle(clampedEnd, gauge.maxPct);
                return (
                  <path
                    key={i}
                    d={arcPath(a1, a2)}
                    fill="none"
                    stroke={color}
                    strokeWidth={STROKE_WIDTH}
                    strokeLinecap="butt"
                    opacity={0.3}
                  />
                );
              })}

              {/* Filled arc up to current value */}
              {gauge.roiPct > 0 && (
                <path
                  d={arcPath(
                    START_ANGLE,
                    pctToAngle(
                      Math.min(gauge.roiPct, gauge.maxPct),
                      gauge.maxPct,
                    ),
                  )}
                  fill="none"
                  stroke={
                    gauge.roiPct < 100
                      ? "var(--gauge-red)"
                      : gauge.roiPct < 150
                        ? "var(--gauge-yellow)"
                        : gauge.roiPct < 300
                          ? "var(--gauge-green)"
                          : "var(--gauge-purple)"
                  }
                  strokeWidth={STROKE_WIDTH}
                  strokeLinecap="round"
                />
              )}

              {/* Needle */}
              <NeedleSvg
                angle={pctToAngle(
                  Math.min(gauge.roiPct, gauge.maxPct),
                  gauge.maxPct,
                )}
              />

              {/* Center value */}
              <text
                x={CX}
                y={CY - 10}
                textAnchor="middle"
                className="fill-foreground text-[20px] font-bold"
              >
                {gauge.roiPct.toFixed(0)}%
              </text>
              <text
                x={CX}
                y={CY + 8}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px]"
              >
                ROI
              </text>
            </svg>

            {/* Status text */}
            <p
              className={cn(
                "text-sm font-semibold",
                getStatusText(gauge.roiPct).className,
              )}
            >
              {getStatusText(gauge.roiPct).label}
            </p>

            {/* Detail items */}
            <div className="grid w-full grid-cols-2 gap-3">
              <DetailItem
                label="API Equivalent"
                value={formatCost(gauge.apiEquivalent)}
              />
              <DetailItem
                label="Subscription"
                value={formatCost(gauge.subCost)}
              />
              <DetailItem
                label="Savings"
                value={formatCost(
                  Math.max(0, gauge.apiEquivalent - gauge.subCost),
                )}
              />
              <DetailItem label="Plan" value={settings!.plan.toUpperCase()} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function NeedleSvg({ angle }: { angle: number }) {
  const tip = angleToPoint(angle);
  return (
    <g>
      {/* Needle line */}
      <line
        x1={CX}
        y1={CY}
        x2={tip.x}
        y2={tip.y}
        stroke="var(--foreground)"
        strokeWidth={2}
        strokeLinecap="round"
      />
      {/* Center dot */}
      <circle cx={CX} cy={CY} r={4} fill="var(--foreground)" />
    </g>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}
