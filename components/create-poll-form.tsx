"use client";

import { useActionState, useRef, useState } from "react";
import { BarChart3, Loader2, Plus, X } from "lucide-react";
import { createPoll } from "@/app/actions/polls";
import type { FormState } from "@/app/actions/artworks";

const initial: FormState = {};
const inputCls =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function CreatePollForm() {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState(["", ""]);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = await createPoll(prev, fd);
    if (result.ok) {
      setOptions(["", ""]);
      setOpen(false);
    }
    return result;
  }, initial);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-2.5 text-sm font-medium text-muted transition hover:border-primary hover:text-primary"
      >
        <BarChart3 className="size-4" />
        Yeni Anket Aç
      </button>
    );
  }

  const errors = [
    state.error,
    ...(state.fieldErrors?.question ?? []),
    ...(state.fieldErrors?.options ?? []),
  ].filter(Boolean);

  return (
    <form ref={formRef} action={action} className="space-y-3 rounded-xl border border-border bg-background/40 p-3.5">
      <input name="question" required maxLength={140} placeholder="Sorun nedir?" className={inputCls} />
      {options.map((value, i) => (
        <div key={i} className="flex gap-2">
          <input
            name="options"
            required
            maxLength={80}
            value={value}
            onChange={(e) => setOptions((o) => o.map((v, j) => (j === i ? e.target.value : v)))}
            placeholder={`Seçenek ${i + 1}`}
            className={inputCls}
          />
          {options.length > 2 && (
            <button
              type="button"
              aria-label="Seçeneği kaldır"
              onClick={() => setOptions((o) => o.filter((_, j) => j !== i))}
              className="rounded-lg p-2 text-muted hover:text-orange"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      ))}
      {options.length < 6 && (
        <button
          type="button"
          onClick={() => setOptions((o) => [...o, ""])}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <Plus className="size-3.5" />
          Seçenek ekle
        </button>
      )}
      {errors.map((e) => (
        <p key={e} className="text-xs text-orange">
          {e}
        </p>
      ))}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-2 text-sm text-muted hover:text-foreground">
          Vazgeç
        </button>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" />}
          Yayınla
        </button>
      </div>
    </form>
  );
}
