"use client";

import { useTransition } from "react";
import { CalendarClock, ExternalLink, Mail, Tag } from "lucide-react";
import { deleteCommission, updateCommissionStatus } from "@/app/actions/commissions";
import { STATUSES, STATUS_META, type CommissionStatusKey, type DeadlineTone } from "@/lib/commission";
import { CommissionFormModal, type CommissionFormData } from "@/components/studio/commission-form-modal";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";

export type CommissionView = CommissionFormData & {
  status: CommissionStatusKey;
  priceLabel: string;
  deadlineLabel: string;
  deadlineTone: DeadlineTone;
};

const TONE_CLS: Record<DeadlineTone, string> = {
  overdue: "border-orange/40 bg-orange/10 text-orange",
  soon: "border-orange/30 bg-orange/10 text-orange",
  ok: "border-transparent text-muted",
  none: "border-transparent text-muted",
};

export function CommissionCard({ commission: c }: { commission: CommissionView }) {
  const [pending, startTransition] = useTransition();
  const meta = STATUS_META[c.status];

  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 transition ${pending ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold leading-snug">{c.title}</h3>
        <select
          aria-label="Durumu değiştir"
          value={c.status}
          disabled={pending}
          onChange={(e) => startTransition(() => updateCommissionStatus(c.id, e.target.value))}
          className={`shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium outline-none ${meta.badge}`}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s} className="bg-surface text-foreground">
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1 text-sm">
        <p className="font-medium">{c.clientName}</p>
        {c.clientContact && (
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <Mail className="size-3.5" />
            <span className="truncate">{c.clientContact}</span>
          </p>
        )}
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <Tag className="size-3.5" />
          {c.category}
        </p>
      </div>

      {c.notes && <p className="line-clamp-2 text-xs text-muted">{c.notes}</p>}

      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <span className="text-lg font-bold text-primary">{c.priceLabel}</span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${TONE_CLS[c.deadlineTone]}`}
        >
          <CalendarClock className="size-3.5" />
          {c.deadlineLabel}
        </span>
      </div>

      <div className="flex items-center gap-2 border-t border-border pt-3">
        <CommissionFormModal commission={c} />
        {c.referenceUrl && (
          <a
            href={c.referenceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted hover:text-primary"
          >
            <ExternalLink className="size-3.5" />
            Referans
          </a>
        )}
        <form action={deleteCommission.bind(null, c.id)} className="ml-auto">
          <ConfirmDeleteButton iconOnly label="Sil" message={`"${c.title}" komisyonu silinsin mi?`} />
        </form>
      </div>
    </article>
  );
}
