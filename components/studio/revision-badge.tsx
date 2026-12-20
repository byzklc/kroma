import { AlertTriangle, RotateCcw } from "lucide-react";

export function RevisionBadge({
  maxRevisions,
  usedRevisions,
}: {
  maxRevisions: number;
  usedRevisions: number;
}) {
  const remaining = Math.max(0, maxRevisions - usedRevisions);

  if (remaining === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-400/10 px-2.5 py-1 text-xs font-medium text-rose-400">
        <span aria-hidden className="size-2 rounded-full bg-rose-400 animate-pulse" />
        <AlertTriangle className="size-3.5" />
        Revize hakkı: 0 / {maxRevisions}
      </span>
    );
  }

  if (remaining === 1) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-400">
        <RotateCcw className="size-3.5" />
        Revize hakkı: 1 / {maxRevisions}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
      <RotateCcw className="size-3.5" />
      Revize hakkı: {remaining} / {maxRevisions}
    </span>
  );
}
