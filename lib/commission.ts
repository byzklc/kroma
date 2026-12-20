export const STATUSES = ["TASLAK", "BOYAMA", "REVIZE", "TESLIM"] as const;
export type CommissionStatusKey = (typeof STATUSES)[number];

export const STATUS_META: Record<CommissionStatusKey, { label: string; badge: string; dot: string }> = {
  TASLAK: { label: "Taslak", badge: "bg-lilac/15 text-lilac border-lilac/30", dot: "bg-lilac" },
  BOYAMA: { label: "Boyama", badge: "bg-sky/15 text-sky border-sky/30", dot: "bg-sky" },
  REVIZE: { label: "Revize", badge: "bg-orange/15 text-orange border-orange/30", dot: "bg-orange" },
  TESLIM: { label: "Teslim", badge: "bg-primary/15 text-primary border-primary/30", dot: "bg-primary" },
};

export function isStatus(v: unknown): v is CommissionStatusKey {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}

export const CURRENCIES = ["TRY", "USD", "EUR"] as const;

export const CATEGORY_SUGGESTIONS = ["İllüstrasyon", "Karakter Tasarımı", "Portre", "Emote", "Logo", "Konsept", "Sketch"];

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("tr-TR", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

export type DeadlineTone = "overdue" | "soon" | "ok" | "none";

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Teslim tarihine kalan günü ve uyarı tonunu hesaplar (teslim edilenler için uyarı yok). */
export function deadlineInfo(deadline: Date | null, status: CommissionStatusKey, now: Date) {
  if (!deadline) return { label: "Tarih belirlenmedi", tone: "none" as DeadlineTone };
  const dateLabel = deadline.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
  if (status === "TESLIM") return { label: dateLabel, tone: "none" as DeadlineTone };

  const diff = Math.round((startOfDay(deadline) - startOfDay(now)) / DAY);
  if (diff < 0) return { label: `${-diff} gün gecikti · ${dateLabel}`, tone: "overdue" as DeadlineTone };
  if (diff === 0) return { label: `Bugün son gün · ${dateLabel}`, tone: "soon" as DeadlineTone };
  return { label: `${diff} gün kaldı · ${dateLabel}`, tone: (diff < 3 ? "soon" : "ok") as DeadlineTone };
}
