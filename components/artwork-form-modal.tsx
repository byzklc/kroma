"use client";

import { useActionState, useRef, useState } from "react";
import { Loader2, Pencil, Plus, X } from "lucide-react";
import { createArtwork, updateArtwork, type FormState } from "@/app/actions/artworks";
import { CATEGORIES } from "@/lib/categories";
import { ImageUploadField } from "@/components/image-upload-field";

type ArtworkData = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  category: string;
};

const initial: FormState = {};
const inputCls =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function ArtworkFormModal({
  artwork,
  challengeId,
  label,
}: {
  artwork?: ArtworkData;
  /** Verilirse çizim bu challenge'a gönderilir. */
  challengeId?: string;
  label?: string;
}) {
  const isEdit = !!artwork;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [uploadKey, setUploadKey] = useState(0);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = isEdit ? await updateArtwork(artwork.id, prev, fd) : await createArtwork(prev, fd);
    if (result.ok) {
      dialogRef.current?.close();
      if (!isEdit) {
        formRef.current?.reset();
        setUploadKey((k) => k + 1);
      }
    }
    return result;
  }, initial);

  const fe = state.fieldErrors;

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={
          isEdit
            ? "inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary"
            : "inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
        }
      >
        {isEdit ? <Pencil className="size-4" /> : <Plus className="size-4" />}
        {isEdit ? "Düzenle" : (label ?? "Yeni Çizim Paylaş")}
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold">{isEdit ? "Çizimi Düzenle" : (label ?? "Yeni Çizim Paylaş")}</h2>
          <button
            type="button"
            aria-label="Kapat"
            onClick={() => dialogRef.current?.close()}
            className="rounded-lg p-1.5 text-muted hover:text-foreground"
          >
            <X className="size-5" />
          </button>
        </div>

        <form ref={formRef} action={action} className="space-y-4 p-6">
          {state.error && (
            <p role="alert" className="rounded-xl border border-orange/40 bg-orange/10 px-3.5 py-2.5 text-sm text-orange">
              {state.error}
            </p>
          )}

          {challengeId && <input type="hidden" name="challengeId" value={challengeId} />}

          <Row label="Başlık" errors={fe?.title}>
            <input name="title" required maxLength={100} defaultValue={artwork?.title} className={inputCls} />
          </Row>
          <ImageUploadField
            key={uploadKey}
            name="imageUrl"
            label="Çizim Görseli"
            folder="artworks"
            defaultValue={artwork?.imageUrl ?? ""}
            required
            errors={fe?.imageUrl}
          />
          <Row label="Kategori" errors={fe?.category}>
            <select name="category" required defaultValue={artwork?.category ?? ""} className={inputCls}>
              <option value="" disabled>
                Seç…
              </option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Row>
          <Row label="Açıklama (isteğe bağlı)" errors={fe?.description}>
            <textarea
              name="description"
              rows={3}
              maxLength={1000}
              defaultValue={artwork?.description ?? ""}
              className={inputCls}
            />
          </Row>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl px-4 py-2.5 text-sm text-muted hover:text-foreground"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60"
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Kaydet" : "Paylaş"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function Row({ label, errors, children }: { label: string; errors?: string[]; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-foreground/90">{label}</span>
      {children}
      {errors?.map((e) => (
        <span key={e} className="block text-xs text-orange">
          {e}
        </span>
      ))}
    </label>
  );
}
