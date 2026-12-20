import { CalendarClock, CheckCircle2 } from "lucide-react";
import type { DeadlineMeta } from "@/lib/commission";

const TONE_STYLES = {
  safe: {
    badge: "border-emerald-400/30 bg-emerald-400/10 text-emerald-400",
    bar: "bg-emerald-400",
    track: "bg-emerald-400/15",
  },
  warning: {
    badge: "border-amber-400/30 bg-amber-400/10 text-amber-400",
    bar: "bg-amber-400",
    track: "bg-amber-400/15",
  },
  urgent: {
    badge: "border-rose-400/35 bg-rose-400/10 text-rose-400",
    bar: "bg-rose-400",
    track: "bg-rose-400/15",
  },
} as const;

export function DeadlineBar({ deadline, showDate = true }: { deadline: DeadlineMeta; showDate?: boolean }) {
  if (deadline.tone === "delivered") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="size-3.5" />
          Teslim edildi
        </span>
        {showDate && deadline.dateLabel && <span className="text-[11px] text-muted">{deadline.dateLabel}</span>}
      </div>
    );
  }

  if (deadline.tone === "none" || deadline.percent === null) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs text-muted">
        <CalendarClock className="size-3.5" />
        Tarih belirlenmedi
      </span>
    );
  }

  const style = TONE_STYLES[deadline.tone];
  const isUrgent = deadline.tone === "urgent";

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}>
          {isUrgent ? (
            <span aria-hidden className="size-2 rounded-full bg-rose-400 animate-pulse" />
          ) : (
            <CalendarClock className="size-3.5" />
          )}
          {deadline.label}
        </span>
        {showDate && deadline.dateLabel && <span className="text-[11px] text-muted">{deadline.dateLabel}</span>}
      </div>
      <div className={`h-1.5 w-full overflow-hidden rounded-full ${style.track}`} aria-hidden>
        <div
          className={`h-full rounded-full transition-all ${style.bar} ${isUrgent ? "animate-pulse" : ""}`}
          style={{ width: `${deadline.percent}%` }}
        />
      </div>
    </div>
  );
}
