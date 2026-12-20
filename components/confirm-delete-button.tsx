"use client";

import { Trash2 } from "lucide-react";

/** Onay isteyen silme butonu. Bir <form action={...}> içinde kullanılır. */
export function ConfirmDeleteButton({
  message,
  label = "Sil",
  iconOnly = false,
}: {
  message: string;
  label?: string;
  iconOnly?: boolean;
}) {
  return (
    <button
      type="submit"
      aria-label={label}
      title={label}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
      className={
        iconOnly
          ? "rounded-lg p-1.5 text-muted transition hover:bg-orange/10 hover:text-orange"
          : "inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2 text-sm font-medium text-orange transition hover:border-orange"
      }
    >
      <Trash2 className="size-4" />
      {!iconOnly && label}
    </button>
  );
}
