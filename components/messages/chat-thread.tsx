"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, CheckCheck, Loader2, Pencil, Send, Trash2, X } from "lucide-react";
import { deleteMessage, sendMessage, updateMessage } from "@/app/actions/messages";
import type { FormState } from "@/app/actions/artworks";

export type ChatMessage = {
  id: string;
  content: string;
  time: string; // sunucuda biçimlendirilmiş
  isMine: boolean;
  isRead: boolean;
};

const initial: FormState = {};
const inputCls =
  "w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function ChatThread({ partnerId, messages }: { partnerId: string; messages: ChatMessage[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lastId, partnerId]);

  return (
    <>
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-muted">Henüz mesaj yok. İlk mesajı sen gönder 👋</p>
        )}
        {messages.map((m) => (
          <Bubble key={m.id} message={m} />
        ))}
        <div ref={endRef} />
      </div>
      <SendForm key={partnerId} partnerId={partnerId} />
    </>
  );
}

function SendForm({ partnerId }: { partnerId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = await sendMessage(partnerId, prev, fd);
    if (result.ok) formRef.current?.reset();
    return result;
  }, initial);

  const error = state.error ?? state.fieldErrors?.content?.[0];

  return (
    <form ref={formRef} action={action} className="border-t border-border p-3">
      {error && <p className="mb-2 text-xs text-orange">{error}</p>}
      <div className="flex items-end gap-2">
        <textarea
          name="content"
          rows={1}
          required
          maxLength={2000}
          placeholder="Mesaj yaz…"
          className={`${inputCls} max-h-32`}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          type="submit"
          disabled={pending}
          aria-label="Gönder"
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:brightness-110 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
        </button>
      </div>
    </form>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const result = await updateMessage(message.id, prev, fd);
    if (result.ok) setEditing(false);
    return result;
  }, initial);

  const mine = message.isMine;

  return (
    <div className={`group flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] sm:max-w-[70%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
        <div
          className={`rounded-2xl px-3.5 py-2 text-sm ${
            mine
              ? "rounded-br-md bg-primary text-primary-foreground"
              : "rounded-bl-md border border-border bg-background"
          }`}
        >
          {editing ? (
            <form action={action} className="space-y-2">
              <textarea
                name="content"
                rows={2}
                required
                maxLength={2000}
                defaultValue={message.content}
                className="w-full resize-none rounded-lg border border-primary-foreground/30 bg-primary-foreground/10 px-2.5 py-1.5 text-sm text-primary-foreground outline-none"
              />
              {(state.error || state.fieldErrors?.content) && (
                <p className="text-xs text-primary-foreground">{state.error ?? state.fieldErrors?.content?.[0]}</p>
              )}
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => setEditing(false)} aria-label="Vazgeç" className="rounded-md p-1 hover:bg-primary-foreground/10">
                  <X className="size-4" />
                </button>
                <button type="submit" disabled={pending} aria-label="Kaydet" className="rounded-md p-1 hover:bg-primary-foreground/10">
                  {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                </button>
              </div>
            </form>
          ) : (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          )}
        </div>

        <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-muted">
          {mine && !editing && (
            <span className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <button type="button" onClick={() => setEditing(true)} aria-label="Düzenle" className="rounded p-0.5 hover:text-primary">
                <Pencil className="size-3.5" />
              </button>
              <form action={deleteMessage.bind(null, message.id)}>
                <button
                  type="submit"
                  aria-label="Sil"
                  onClick={(e) => {
                    if (!confirm("Mesaj silinsin mi?")) e.preventDefault();
                  }}
                  className="rounded p-0.5 hover:text-orange"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </form>
            </span>
          )}
          <span>{message.time}</span>
          {mine && <CheckCheck className={`size-3.5 ${message.isRead ? "text-primary" : ""}`} aria-label={message.isRead ? "Okundu" : "Gönderildi"} />}
        </div>
      </div>
    </div>
  );
}
