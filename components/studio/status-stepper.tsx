import { Check } from "lucide-react";
import { STATUSES, STATUS_META, type CommissionStatusKey } from "@/lib/commission";

export function StatusStepper({
  status,
  compact = false,
}: {
  status: CommissionStatusKey;
  compact?: boolean;
}) {
  const activeIndex = STATUSES.indexOf(status);

  if (compact) {
    return (
      <div className="space-y-1.5" aria-label={`Aşama: ${STATUS_META[status].label}`}>
        <div className="grid grid-cols-4 gap-1.5">
          {STATUSES.map((s, idx) => {
            const done = idx <= activeIndex;
            const current = idx === activeIndex;
            return (
              <div key={s} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition ${
                    current
                      ? status === "REVIZE"
                        ? "bg-orange"
                        : "bg-primary"
                      : done
                        ? "bg-primary/60"
                        : "bg-border"
                  }`}
                />
                <p
                  className={`truncate text-[10px] font-medium ${
                    current ? "text-foreground" : done ? "text-muted" : "text-muted/50"
                  }`}
                >
                  {STATUS_META[s].label}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <ol className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Sipariş aşamaları">
      {STATUSES.map((s, idx) => {
        const done = idx < activeIndex;
        const current = idx === activeIndex;
        const reached = idx <= activeIndex;

        return (
          <li key={s} className="flex flex-col items-center text-center">
            <div className="relative flex w-full items-center justify-center">
              {idx > 0 && (
                <span
                  aria-hidden
                  className={`absolute right-1/2 top-1/2 h-0.5 w-full -translate-y-1/2 ${
                    reached ? "bg-primary/70" : "bg-border"
                  }`}
                />
              )}
              <span
                className={`relative z-10 flex size-8 items-center justify-center rounded-full border text-xs font-bold transition ${
                  current
                    ? status === "REVIZE"
                      ? "border-orange bg-orange/20 text-orange ring-4 ring-orange/15"
                      : "border-primary bg-primary text-primary-foreground ring-4 ring-primary/20"
                    : done
                      ? "border-primary bg-primary/20 text-primary"
                      : "border-border bg-background text-muted"
                }`}
              >
                {done ? <Check className="size-4" /> : idx + 1}
              </span>
            </div>
            <span
              className={`mt-2 text-xs font-medium ${
                current ? "text-foreground" : done ? "text-primary/90" : "text-muted"
              }`}
            >
              {STATUS_META[s].label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
