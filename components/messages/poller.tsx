"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";

/** Belirli aralıkla sunucu verisini hafifçe yeniler (sekme görünürken). */
export function Poller({ intervalMs = 6000 }: { intervalMs?: number }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        startTransition(() => router.refresh());
      }
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);

  return null;
}
