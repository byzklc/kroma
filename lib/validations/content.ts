import { z } from "zod";
import { CATEGORIES } from "@/lib/categories";

const httpUrl = z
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
  }, "Geçerli bir http(s) görsel bağlantısı girin");

export const artworkSchema = z.object({
  title: z.string().trim().min(2, "Başlık en az 2 karakter olmalı").max(100),
  description: z.string().trim().max(1000, "Açıklama en fazla 1000 karakter").optional(),
  imageUrl: httpUrl,
  category: z.enum(CATEGORIES, "Geçerli bir kategori seçin"),
});

export const challengeSchema = z.object({
  title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı").max(100),
  description: z.string().trim().min(10, "Açıklama en az 10 karakter olmalı").max(1500),
  endsAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Geçerli bir bitiş tarihi seçin")
    .transform((v) => new Date(`${v}T23:59:59`))
    .refine((d) => !Number.isNaN(d.getTime()), "Geçerli bir bitiş tarihi seçin"),
});

export const commentSchema = z.object({
  content: z.string().trim().min(1, "Yorum boş olamaz").max(500, "Yorum en fazla 500 karakter"),
});

export const pollSchema = z.object({
  question: z.string().trim().min(5, "Soru en az 5 karakter olmalı").max(140),
  options: z
    .array(z.string().trim().min(1, "Boş seçenek olamaz").max(80, "Seçenek en fazla 80 karakter"))
    .min(2, "En az 2 seçenek gerekli")
    .max(6, "En fazla 6 seçenek eklenebilir"),
});
