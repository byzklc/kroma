"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, ExternalLink, Link2, Mail, Tag, UserCheck } from "lucide-react";
import { deleteCommission, updateCommissionStatus } from "@/app/actions/commissions";
import { STATUSES, STATUS_META, type CommissionStatusKey, type DeadlineMeta } from "@/lib/commission";
import {
  CommissionFormModal,
  type CommissionFormData,
  type KromaUserOption,
} from "@/components/studio/commission-form-modal";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";
import { DeadlineBar } from "@/components/studio/deadline-bar";

export type CommissionView = CommissionFormData & {
  status: CommissionStatusKey;
  priceLabel: string;
  deadline: DeadlineMeta;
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

      <div className="mt-auto space-y-2.5 pt-1">
        <span className="block text-lg font-bold text-primary">{c.priceLabel}</span>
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
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-muted hover:text-primary"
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
