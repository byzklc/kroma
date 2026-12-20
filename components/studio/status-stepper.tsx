import { Check } from "lucide-react";
import { STATUSES, STATUS_META, type CommissionStatusKey } from "@/lib/commission";

const PROGRESS_PERCENT: Record<CommissionStatusKey, number> = {
  TASLAK: 25,
  BOYAMA: 50,
  REVIZE: 75,
  TESLIM: 100,
};

export function StatusStepper({
  status,
  compact = false,
}: {
  status: CommissionStatusKey;
  compact?: boolean;
}) {
  const activeIndex = STATUSES.indexOf(status);
  const percent = PROGRESS_PERCENT[status];
  const barColor = status === "REVIZE" ? "bg-orange" : "bg-primary";

  if (compact) {
    return (
      <div className="space-y-2" aria-label={`İlerleme: %${percent}, Aşama: ${STATUS_META[status].label}`}>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted">İlerleme</span>
          <span className={`font-semibold ${status === "REVIZE" ? "text-orange" : "text-primary"}`}>%{percent}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full rounded-full transition-all duration-300 ${barColor}`} style={{ width: `${percent}%` }} />
        </div>
        <div className="grid grid-cols-4 gap-1 text-center">
          {STATUSES.map((s, idx) => {
            const current = idx === activeIndex;
            const done = idx < activeIndex;
            return (
              <span
                key={s}
                className={`truncate text-[11px] font-medium ${
                  current ? "text-foreground" : done ? "text-primary/80" : "text-muted/60"
                }`}
              >
                {STATUS_META[s].label}
              </span>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground/90">{STATUS_META[status].label} aşamasında</span>
          <span className={`font-bold ${status === "REVIZE" ? "text-orange" : "text-primary"}`}>%{percent}</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-border" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full rounded-full transition-all duration-300 ${barColor}`} style={{ width: `${percent}%` }} />
        </div>
      </div>

      <ol className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Sipariş aşamaları">
        {STATUSES.map((s, idx) => {
          const done = idx < activeIndex;
          const current = idx === activeIndex;

          return (
            <li key={s} className="flex flex-col items-center text-center">
              <span
                className={`flex size-7 items-center justify-center rounded-full border text-xs font-bold transition ${
                  current
                    ? status === "REVIZE"
                      ? "border-orange bg-orange/20 text-orange ring-4 ring-orange/15"
                      : "border-primary bg-primary text-primary-foreground ring-4 ring-primary/20"
                    : done
                      ? "border-primary bg-primary/20 text-primary"
                      : "border-border bg-background text-muted"
                }`}
              >
                {done ? <Check className="size-3.5" /> : idx + 1}
              </span>
              <span
                className={`mt-1.5 text-xs font-medium ${
                  current ? "text-foreground" : done ? "text-primary/90" : "text-muted"
                }`}
              >
                {STATUS_META[s].label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
