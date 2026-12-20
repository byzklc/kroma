"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Avatar } from "@/components/avatar";

type Person = { id: string; name: string; username: string; avatarUrl: string | null };

export function NewChatSearch({ people }: { people: Person[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const results = q
    ? people.filter((p) => p.name.toLowerCase().includes(q) || p.username.toLowerCase().includes(q)).slice(0, 6)
    : [];

  return (
    <div className="relative">
      <label className="relative block">
        <span className="sr-only">Yeni sohbet başlat</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Yeni sohbet için kişi ara…"
          className="w-full rounded-xl border border-border bg-background py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>

      {q && (
        <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-border bg-surface shadow-xl shadow-black/40">
          {results.length === 0 && <li className="px-3 py-2.5 text-sm text-muted">Sonuç yok.</li>}
          {results.map((p) => (
            <li key={p.id}>
              <Link
                href={`/messages?user=${p.id}`}
                onClick={() => setQuery("")}
                className="flex items-center gap-3 px-3 py-2 hover:bg-background/60"
              >
                <Avatar name={p.name} avatarUrl={p.avatarUrl} className="size-8" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-muted">@{p.username}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
