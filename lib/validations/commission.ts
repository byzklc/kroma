import { z } from "zod";
import { CURRENCIES, STATUSES } from "@/lib/commission";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const checkboxBool = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const commissionSchema = z
  .object({
    title: z.string().trim().min(2, "Başlık en az 2 karakter olmalı").max(120),
    clientName: z.string().trim().min(2, "Müşteri adı en az 2 karakter olmalı").max(80),
    clientContact: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
    clientUsername: z.preprocess(
      (v) => {
        if (typeof v !== "string") return undefined;
        const cleaned = v.trim().replace(/^@+/, "").toLowerCase();
        return cleaned === "" ? undefined : cleaned;
      },
      z
        .string()
        .regex(/^[a-z0-9_]{3,20}$/, "Geçerli bir kullanıcı adı girin (ör. deniz)")
        .optional(),
    ),
    category: z.string().trim().min(2, "Kategori girin").max(60),
    price: z.coerce
      .number("Geçerli bir fiyat girin")
      .min(0, "Fiyat negatif olamaz")
      .max(99_999_999, "Fiyat çok yüksek"),
    currency: z.enum(CURRENCIES, "Geçerli bir para birimi seçin"),
    status: z.enum(STATUSES, "Geçerli bir durum seçin"),
    maxRevisions: z.coerce
      .number("Geçerli bir sayı girin")
      .int("Tam sayı olmalı")
      .min(0, "Negatif olamaz")
      .max(50, "En fazla 50 olabilir"),
    usedRevisions: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number("Geçerli bir sayı girin")
        .int("Tam sayı olmalı")
        .min(0, "Negatif olamaz")
        .max(50, "En fazla 50 olabilir")
        .default(0),
    ),
    allowPaidRevisions: checkboxBool.default(false),
    paidRevisionPrice: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number("Geçerli bir ek revize ücreti girin")
        .min(0, "Ücret negatif olamaz")
        .max(99_999_999, "Ücret çok yüksek")
        .optional(),
    ),
    deadline: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Geçerli bir tarih seçin")
        .transform((v) => new Date(`${v}T12:00:00`))
        .refine((d) => !Number.isNaN(d.getTime()), "Geçerli bir tarih seçin")
        .optional(),
    ),
    referenceUrl: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .max(2000)
        .refine((v) => {
          try {
            const u = new URL(v);
            return u.protocol === "http:" || u.protocol === "https:";
          } catch {
            return false;
          }
        }, "Geçerli bir http(s) bağlantısı girin")
        .optional(),
    ),
    notes: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
  })
  .refine((d) => !d.allowPaidRevisions || (d.paidRevisionPrice !== undefined && d.paidRevisionPrice > 0), {
    path: ["paidRevisionPrice"],
    message: "Ücretli revize açıkken geçerli bir ek ücret girin",
  });

export const stepSchema = z.object({
  title: z.string().trim().min(2, "Madde adı en az 2 karakter olmalı").max(120),
  weight: z.coerce.number("Geçerli bir ağırlık girin").int().min(1, "En az 1").max(100, "En fazla 100").default(25),
});

export const revisionRequestSchema = z.object({
  note: z.string().trim().min(3, "Revize açıklaman en az 3 karakter olmalı").max(500, "En fazla 500 karakter"),
});
