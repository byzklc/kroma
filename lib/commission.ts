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

export type DeadlineTone = "delivered" | "safe" | "warning" | "urgent" | "none";

export type DeadlineMeta = {
  label: string;
  dateLabel: string | null;
  tone: DeadlineTone;
  /** 0–100 arası kalan süre çubuğu doluluğu; null ise bar gösterilmez. */
  percent: number | null;
};

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Teslim tarihine kalan günü, uyarı tonunu ve ilerleme çubuğu doluluğunu hesaplar. */
export function deadlineInfo(deadline: Date | null, status: CommissionStatusKey, now: Date): DeadlineMeta {
  const dateLabel = deadline
    ? deadline.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" })
    : null;

  if (status === "TESLIM") {
    return { label: "Teslim edildi", dateLabel, tone: "delivered", percent: null };
  }

  if (!deadline) {
    return { label: "Tarih belirlenmedi", dateLabel: null, tone: "none", percent: null };
  }

  const diff = Math.round((startOfDay(deadline) - startOfDay(now)) / DAY);

  if (diff < 0) {
    return { label: `${-diff} gün gecikti`, dateLabel, tone: "urgent", percent: 100 };
  }
  if (diff === 0) {
    return { label: "Bugün son gün", dateLabel, tone: "urgent", percent: 10 };
  }
  if (diff <= 3) {
    return { label: `${diff} gün kaldı`, dateLabel, tone: "urgent", percent: Math.max(14, Math.round((diff / 14) * 100)) };
  }
  if (diff <= 6) {
    return { label: `${diff} gün kaldı`, dateLabel, tone: "warning", percent: Math.round((diff / 14) * 100) };
  }
  return {
    label: `${diff} gün kaldı`,
    dateLabel,
    tone: "safe",
    percent: Math.min(100, Math.max(55, Math.round((diff / 14) * 100))),
  };
}
