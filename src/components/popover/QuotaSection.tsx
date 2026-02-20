import type { QuotaInfo } from "@/types/stats";
import { QuotaBarRow } from "./QuotaBarRow";

interface QuotaSectionProps {
  quota: QuotaInfo;
}

export function QuotaSection({ quota }: QuotaSectionProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {/* Section title: 12px, 600 weight, muted */}
      <span className="text-xs font-semibold text-muted-foreground">QUOTA</span>

      <QuotaBarRow
        label="Session"
        pct={quota.sessionPct}
        reset={quota.sessionReset}
      />
      <QuotaBarRow
        label="All"
        pct={quota.weekAllPct}
        reset={quota.weekAllReset}
      />
      <QuotaBarRow
        label="Sonnet"
        pct={quota.weekSonnetPct}
        reset={quota.weekSonnetReset}
      />
    </div>
  );
}
