"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, X } from "lucide-react";
import { createCommission, updateCommission } from "@/app/actions/commissions";
import type { FormState } from "@/app/actions/artworks";
import { CATEGORY_SUGGESTIONS, CURRENCIES, STATUSES, STATUS_META } from "@/lib/commission";
import { ImageUploadField } from "@/components/image-upload-field";

export type CommissionFormData = {
  id: string;
  title: string;
  clientName: string;
  clientContact: string | null;
  clientUsername: string | null;
  category: string;
  price: number;
  currency: string;
  status: string;
  maxRevisions: number;
  usedRevisions: number;
  allowPaidRevisions: boolean;
  paidRevisionPrice: number | null;
  deadlineDate: string; // yyyy-mm-dd veya ""
  referenceUrl: string | null;
  notes: string | null;
};

export type KromaUserOption = { username: string; name: string };

const initial: FormState = {};
const inputCls =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function CommissionFormModal({
  commission,
  defaults,
  defaultOpen = false,
  kromaUsers = [],
}: {
  commission?: CommissionFormData;
  /** Yeni komisyon için ön doldurma (ör. mesajlardan gelen müşteri bilgisi). */
  defaults?: { clientName?: string; clientContact?: string; clientUsername?: string };
  defaultOpen?: boolean;
  kromaUsers?: KromaUserOption[];
}) {
  const isEdit = !!commission;
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [allowPaid, setAllowPaid] = useState(commission?.allowPaidRevisions ?? false);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = isEdit ? await updateCommission(commission.id, prev, fd) : await createCommission(prev, fd);
    if (result.ok) dialogRef.current?.close();
    return result;
  }, initial);
  const fe = state.fieldErrors;

  useEffect(() => {
    if (defaultOpen) dialogRef.current?.showModal();
  }, [defaultOpen]);

  const userListId = commission ? `kroma-users-${commission.id}` : "kroma-users-new";

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={
          isEdit
            ? "inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium transition hover:border-primary hover:text-primary"
            : "inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
        }
      >
        {isEdit ? <Pencil className="size-3.5" /> : <Plus className="size-4" />}
        {isEdit ? "Düzenle" : "Yeni Komisyon"}
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => defaultOpen && router.replace("/studio")}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
        className="m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-6 py-4">
          <h2 className="text-lg font-semibold">{isEdit ? "Komisyonu Düzenle" : "Yeni Komisyon"}</h2>
          <button type="button" aria-label="Kapat" onClick={() => dialogRef.current?.close()} className="rounded-lg p-1.5 text-muted hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>

        <form action={action} className="grid gap-4 p-6 sm:grid-cols-2">
          {state.error && (
            <p role="alert" className="rounded-xl border border-orange/40 bg-orange/10 px-3.5 py-2.5 text-sm text-orange sm:col-span-2">
              {state.error}
            </p>
          )}

          <Row label="Proje başlığı" errors={fe?.title} wide>
            <input name="title" required maxLength={120} defaultValue={commission?.title} className={inputCls} />
          </Row>
          <Row label="Müşteri adı" errors={fe?.clientName}>
            <input
              name="clientName"
              required
              maxLength={80}
              defaultValue={commission?.clientName ?? defaults?.clientName}
              className={inputCls}
            />
          </Row>
          <Row label="İletişim bilgisi" errors={fe?.clientContact}>
            <input
              name="clientContact"
              maxLength={120}
              placeholder="@kullanici / e-posta"
              defaultValue={commission?.clientContact ?? defaults?.clientContact ?? ""}
              className={inputCls}
            />
          </Row>
          <Row
            label="Kroma Kullanıcısı (Müşteri @kullaniciadi)"
            hint="İsteğe bağlı. Bağlarsan müşteri kendi Stüdyo > Siparişlerim sekmesinde işi takip edebilir."
            errors={fe?.clientUsername}
            wide
          >
            <input
              name="clientUsername"
              list={kromaUsers.length > 0 ? userListId : undefined}
              maxLength={25}
              placeholder="@kullaniciadi (dış müşteri için boş bırak)"
              defaultValue={commission?.clientUsername ?? defaults?.clientUsername ?? ""}
              className={inputCls}
            />
            {kromaUsers.length > 0 && (
              <datalist id={userListId}>
                {kromaUsers.map((u) => (
                  <option key={u.username} value={u.username}>
                    {u.name} (@{u.username})
                  </option>
                ))}
              </datalist>
            )}
          </Row>
          <Row label="Kategori" errors={fe?.category}>
            <input
              name="category"
              required
              list="commission-categories"
              maxLength={60}
              defaultValue={commission?.category}
              className={inputCls}
            />
            <datalist id="commission-categories">
              {CATEGORY_SUGGESTIONS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Row>
          <Row label="Durum" errors={fe?.status}>
            <select name="status" defaultValue={commission?.status ?? "TASLAK"} className={inputCls}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>
          </Row>
          <Row label="Fiyat" errors={fe?.price}>
            <input
              name="price"
              type="number"
              required
              min={0}
              step="0.01"
              inputMode="decimal"
              defaultValue={commission?.price ?? ""}
              className={inputCls}
            />
          </Row>
          <Row label="Para birimi" errors={fe?.currency}>
            <select name="currency" defaultValue={commission?.currency ?? "TRY"} className={inputCls}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Row>
          <Row label="Teslim tarihi" errors={fe?.deadline}>
            <input name="deadline" type="date" defaultValue={commission?.deadlineDate ?? ""} className={inputCls} />
          </Row>
          <Row label="Toplam Revize Hakkı" errors={fe?.maxRevisions}>
            <input
              name="maxRevisions"
              type="number"
              required
              min={0}
              max={50}
              step={1}
              defaultValue={commission?.maxRevisions ?? 3}
              className={inputCls}
            />
          </Row>
          {isEdit ? (
            <Row label="Kullanılan Revize" errors={fe?.usedRevisions}>
              <input
                name="usedRevisions"
                type="number"
                required
                min={0}
                max={50}
                step={1}
                defaultValue={commission.usedRevisions}
                className={inputCls}
              />
            </Row>
          ) : (
            <input type="hidden" name="usedRevisions" value="0" />
          )}

          <div className="space-y-3 rounded-xl border border-border bg-background/40 p-3.5 sm:col-span-2">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <span className="block text-sm font-medium text-foreground/90">Ücretli ek revizeye izin ver</span>
                <span className="block text-[11px] text-muted">
                  Ücretsiz revize hakkı dolduğunda müşteri ek ücretle revize talep edebilir.
                </span>
              </div>
              <input
                type="checkbox"
                name="allowPaidRevisions"
                checked={allowPaid}
                onChange={(e) => setAllowPaid(e.target.checked)}
                className="size-4 accent-primary"
              />
            </label>
            {allowPaid && (
              <Row label="Ek Revize Ücreti" errors={fe?.paidRevisionPrice}>
                <input
                  name="paidRevisionPrice"
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  inputMode="decimal"
                  placeholder="250"
                  defaultValue={commission?.paidRevisionPrice ?? ""}
                  className={inputCls}
                />
              </Row>
            )}
          </div>

          <div className="sm:col-span-2">
            <ImageUploadField
              name="referenceUrl"
              label="Referans Görseli (isteğe bağlı)"
              folder="references"
              defaultValue={commission?.referenceUrl ?? ""}
              errors={fe?.referenceUrl}
            />
          </div>
          <Row label="Notlar" errors={fe?.notes} wide>
            <textarea name="notes" rows={3} maxLength={2000} defaultValue={commission?.notes ?? ""} className={inputCls} />
          </Row>

          <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
            <button type="button" onClick={() => dialogRef.current?.close()} className="rounded-xl px-4 py-2.5 text-sm text-muted hover:text-foreground">
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60"
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Kaydet" : "Oluştur"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function Row({
  label,
  hint,
  errors,
  wide,
  children,
}: {
  label: string;
  hint?: string;
  errors?: string[];
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`block space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-sm font-medium text-foreground/90">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted">{hint}</span>}
      {errors?.map((e) => (
        <span key={e} className="block text-xs text-orange">
          {e}
        </span>
      ))}
    </label>
  );
}
