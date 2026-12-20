"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Pencil, Send, Trash2, X, Check } from "lucide-react";
import { addComment, deleteComment, updateComment } from "@/app/actions/comments";
import type { FormState } from "@/app/actions/artworks";

export type CommentData = {
  id: string;
  content: string;
  createdAt: string; // ISO
  author: { username: string; name: string; avatarUrl: string | null };
  isMine: boolean;
};

const initial: FormState = {};
const inputCls =
  "w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function CommentForm({ artworkId }: { artworkId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(addComment.bind(null, artworkId), initial);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-2">
      <textarea name="content" rows={2} maxLength={500} required placeholder="Bir yorum yaz…" className={inputCls} />
      {(state.error || state.fieldErrors?.content) && (
        <p className="text-xs text-orange">{state.error ?? state.fieldErrors?.content?.[0]}</p>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          Gönder
        </button>
      </div>
    </form>
  );
}

export function CommentItem({ comment }: { comment: CommentData }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = await updateComment(comment.id, prev, fd);
    if (result.ok) setEditing(false);
    return result;
  }, initial);

  const initialLetter = comment.author.name.trim().charAt(0).toUpperCase();
  const date = new Date(comment.createdAt).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });

  return (
    <li className="flex gap-3">
      {comment.author.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={comment.author.avatarUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lilac/20 text-sm font-semibold text-lilac">
          {initialLetter}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <Link href={`/profile/${comment.author.username}`} className="font-semibold text-foreground hover:text-primary">
            @{comment.author.username}
          </Link>
          <span>{date}</span>
        </div>

        {editing ? (
          <form action={action} className="mt-1.5 space-y-2">
            <textarea name="content" rows={2} maxLength={500} required defaultValue={comment.content} className={inputCls} />
            {(state.error || state.fieldErrors?.content) && (
              <p className="text-xs text-orange">{state.error ?? state.fieldErrors?.content?.[0]}</p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={pending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
              >
                {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                Kaydet
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-muted hover:text-foreground"
              >
                <X className="size-3.5" />
                Vazgeç
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{comment.content}</p>
        )}

        {comment.isMine && !editing && (
          <div className="mt-1 flex gap-1">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted hover:text-primary"
            >
              <Pencil className="size-3.5" />
              Düzenle
            </button>
            <form action={deleteComment.bind(null, comment.id)}>
              <button
                type="submit"
                onClick={(e) => {
                  if (!confirm("Yorum silinsin mi?")) e.preventDefault();
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted hover:text-orange"
              >
                <Trash2 className="size-3.5" />
                Sil
              </button>
            </form>
          </div>
        )}
      </div>
    </li>
  );
}
