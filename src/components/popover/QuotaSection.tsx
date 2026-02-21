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

      {quota.quotas.map((slot) => (
        <QuotaBarRow
          key={slot.label}
          label={slot.label}
          pct={slot.pct}
          reset={slot.reset}
        />
      ))}
    </div>
  );
}
