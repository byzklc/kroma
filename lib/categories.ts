export const CATEGORIES = ["Sketch", "Portre", "Tam Boy", "Emote"] as const;
export type Category = (typeof CATEGORIES)[number];

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

/** Kategori rozeti renkleri (tema tonları). */
export const CATEGORY_STYLES: Record<string, string> = {
  Sketch: "bg-sky/15 text-sky",
  Portre: "bg-lilac/15 text-lilac",
  "Tam Boy": "bg-primary/15 text-primary",
  Emote: "bg-orange/15 text-orange",
};
