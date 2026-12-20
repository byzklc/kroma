"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, ExternalLink, Link2, Mail, Plus, Tag, UserCheck } from "lucide-react";
import { addRevisionAllowance, deleteCommission, updateCommissionStatus } from "@/app/actions/commissions";
import { STATUSES, STATUS_META, formatMoney, type CommissionStatusKey, type DeadlineMeta } from "@/lib/commission";
import {
  CommissionFormModal,
  type CommissionFormData,
  type KromaUserOption,
} from "@/components/studio/commission-form-modal";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { DeadlineBar } from "@/components/studio/deadline-bar";
import { ProgressPanel, type StepView } from "@/components/studio/progress-panel";
import { RevisionBadge } from "@/components/studio/revision-badge";
import { ArtistRevisionRequests, type RevisionRequestView } from "@/components/studio/revision-requests-box";

export type CommissionView = CommissionFormData & {
  status: CommissionStatusKey;
  progress: number;
  useChecklist: boolean;
  extraRevisionTotal: number;
  priceLabel: string;
  deadline: DeadlineMeta;
  steps: StepView[];
  revisionRequests: RevisionRequestView[];
};

export function CommissionCard({
  commission: c,
  kromaUsers = [],
}: {
  commission: CommissionView;
  kromaUsers?: KromaUserOption[];
}) {
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const meta = STATUS_META[c.status];
  const isUrgent = c.deadline.tone === "urgent";
  const hasExtra = c.extraRevisionTotal > 0;
  const totalLabel = formatMoney(c.price + c.extraRevisionTotal, c.currency);
  const extraLabel = formatMoney(c.extraRevisionTotal, c.currency);

  async function copyTrackLink() {
    const url = `${window.location.origin}/track/${c.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Takip linkini kopyala:", url);
    }
  }

  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border bg-surface p-4 transition ${
        isUrgent ? "border-rose-400/35" : "border-border"
      } ${pending ? "opacity-60" : ""}`}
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
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{c.clientName}</p>
          {c.clientUsername && (
            <Link
              href={`/profile/${c.clientUsername}`}
              className="inline-flex items-center gap-1 rounded-full bg-lilac/15 px-2 py-0.5 text-[11px] font-medium text-lilac hover:brightness-110"
            >
              <UserCheck className="size-3" />@{c.clientUsername}
            </Link>
          )}
        </div>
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

      {/* Bekleyen müşteri revize talepleri */}
      <ArtistRevisionRequests requests={c.revisionRequests} currency={c.currency} />

      {/* Ana İlerleme + Madde Listesi + Ayrı Revize Barları */}
      <ProgressPanel
        editable
        commissionId={c.id}
        progress={c.progress}
        useChecklist={c.useChecklist}
        steps={c.steps}
      />

      {/* Revize hakkı rozeti + +1 Revize Hakkı butonu */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RevisionBadge maxRevisions={c.maxRevisions} usedRevisions={c.usedRevisions} />
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => addRevisionAllowance(c.id))}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-medium text-muted transition hover:border-primary hover:text-primary disabled:opacity-40"
        >
          <Plus className="size-3" />
          +1 Revize Hakkı
        </button>
      </div>

      {/* Fiyat + Dinamik Ek Revize Toplamı */}
      <div className="mt-auto space-y-2.5 pt-1">
        {hasExtra ? (
          <div className="rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
            <p className="text-muted">
              Ana: <span className="font-medium text-foreground">{c.priceLabel}</span> + Ek Revize:{" "}
              <span className="font-medium text-amber-400">{extraLabel}</span>
            </p>
            <p className="mt-0.5 text-sm font-bold text-primary">Toplam: {totalLabel}</p>
          </div>
        ) : (
          <span className="block text-lg font-bold text-primary">{c.priceLabel}</span>
        )}
        <DeadlineBar deadline={c.deadline} />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <CommissionFormModal commission={c} kromaUsers={kromaUsers} />
        <button
          type="button"
          onClick={copyTrackLink}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
            copied
              ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-400"
              : "border-border text-muted hover:border-primary hover:text-primary"
          }`}
        >
          {copied ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
          {copied ? "Kopyalandı" : "Takip Linki"}
        </button>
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
