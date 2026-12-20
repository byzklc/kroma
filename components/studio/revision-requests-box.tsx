"use client";

import { useActionState, useState, useTransition } from "react";
import { BellRing, Check, Loader2, Lock, RotateCcw, Send, X } from "lucide-react";
import {
  approveRevisionRequest,
  createRevisionRequest,
  rejectRevisionRequest,
} from "@/app/actions/commissions";
import type { FormState } from "@/app/actions/artworks";
import { formatMoney } from "@/lib/commission";

export type RevisionRequestView = {
  id: string;
  note: string;
  isPaid: boolean;
  extraPrice: number | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
};

/** Çizer kartındaki gelen PENDING revize talepleri paneli. */
export function ArtistRevisionRequests({
  requests,
  currency,
}: {
  requests: RevisionRequestView[];
  currency: string;
}) {
  const pendingList = requests.filter((r) => r.status === "PENDING");
  const [pending, startTransition] = useTransition();
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});

  if (pendingList.length === 0) return null;

  return (
    <div className="space-y-2 rounded-xl border border-amber-400/35 bg-amber-400/10 p-3">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400">
        <BellRing className="size-3.5 animate-pulse" />
        Bekleyen Revize Talebi ({pendingList.length})
      </div>

      {pendingList.map((req) => {
        const defaultPrice = req.extraPrice !== null ? String(req.extraPrice) : "";
        const priceVal = priceInputs[req.id] ?? defaultPrice;
        return (
          <div key={req.id} className="space-y-2 rounded-lg border border-border/70 bg-surface/90 p-2.5 text-xs">
            <p className="whitespace-pre-wrap text-foreground">&ldquo;{req.note}&rdquo;</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  req.isPaid ? "bg-amber-400/15 text-amber-400" : "bg-emerald-400/15 text-emerald-400"
                }`}
              >
                {req.isPaid
                  ? `Ücretli (+${formatMoney(req.extraPrice ?? 0, currency)})`
                  : "Ücretsiz hak"}
              </span>

              {req.isPaid && (
                <label className="flex items-center gap-1 text-[11px] text-muted">
                  <span>Ücret:</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={priceVal}
                    onChange={(e) => setPriceInputs((prev) => ({ ...prev, [req.id]: e.target.value }))}
                    className="w-20 rounded-md border border-border bg-background px-2 py-0.5 text-xs text-foreground outline-none focus:border-primary"
                  />
                </label>
              )}
            </div>

            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  startTransition(() =>
                    approveRevisionRequest(req.id, req.isPaid ? Number(priceVal) : undefined),
                  )
                }
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-50"
              >
                <Check className="size-3.5" />
                Onayla
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => rejectRevisionRequest(req.id))}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-border px-2.5 py-1.5 font-medium text-muted hover:border-rose-400 hover:text-rose-400 disabled:opacity-50"
              >
                <X className="size-3.5" />
                Reddet
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const initial: FormState = {};

/** Müşteri kartındaki "Revize İste" / "Ücretli Revize İste" / "Ek revize kapalı" akışı. */
export function ClientRevisionRequestBox({
  commissionId,
  maxRevisions,
  usedRevisions,
  allowPaidRevisions,
  paidRevisionPrice,
  currency,
  pendingCount,
}: {
  commissionId: string;
  maxRevisions: number;
  usedRevisions: number;
  allowPaidRevisions: boolean;
  paidRevisionPrice: number | null;
  currency: string;
  pendingCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await createRevisionRequest(commissionId, prev, fd);
    if (res.ok) setOpen(false);
    return res;
  }, initial);

  const remaining = Math.max(0, maxRevisions - usedRevisions);
  const isPaid = remaining === 0;
  const blocked = isPaid && !allowPaidRevisions;
  const paidLabel = formatMoney(paidRevisionPrice ?? 0, currency);

  return (
    <div className="space-y-2">
      {pendingCount > 0 && (
        <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-xs text-amber-400">
          {pendingCount} adet revize talebin çizer onayı bekliyor.
        </p>
      )}

      {blocked ? (
        <button
          type="button"
          disabled
          className="inline-flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-border bg-background/40 px-3 py-2 text-xs font-medium text-muted opacity-70"
        >
          <Lock className="size-3.5" />
          Ek revize kapalı
        </button>
      ) : !open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            isPaid
              ? "border-amber-400/40 bg-amber-400/10 text-amber-400 hover:bg-amber-400/20"
              : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
          }`}
        >
          <RotateCcw className="size-3.5" />
          {isPaid ? `Ücretli Revize İste (+${paidLabel})` : "Revize İste"}
        </button>
      ) : (
        <form action={action} className="space-y-2 rounded-xl border border-border bg-background/60 p-3">
          <p className="text-xs font-medium text-foreground">
            {isPaid ? `Ücretli revize talebi (+${paidLabel})` : "Ücretsiz revize talebi"}
          </p>
          <textarea
            name="note"
            required
            rows={2}
            maxLength={500}
            placeholder="Değiştirilmesini istediğin detayı yaz…"
            className="w-full resize-none rounded-lg border border-border bg-background px-2.5 py-2 text-xs outline-none focus:border-primary"
          />
          {(state.error || state.fieldErrors?.note) && (
            <p className="text-xs text-rose-400">{state.error ?? state.fieldErrors?.note?.[0]}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2.5 py-1.5 text-xs text-muted hover:text-foreground"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-50"
            >
              {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
              Gönder
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
