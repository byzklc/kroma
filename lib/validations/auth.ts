import { z } from "zod";

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Ad en az 2 karakter olmalı").max(60),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,20}$/, "3-20 karakter; yalnızca harf, rakam ve alt çizgi"),
    email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin").max(120),
    password: z
      .string()
      .min(8, "Şifre en az 8 karakter olmalı")
      .max(72, "Şifre en fazla 72 karakter olabilir"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Şifreler eşleşmiyor",
  });

export const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(1, "E-posta veya kullanıcı adı girin"),
  password: z.string().min(1, "Şifre girin"),
});
