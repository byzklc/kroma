"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession } from "@/lib/session";
import { loginSchema, registerSchema } from "@/lib/validations/auth";

export type AuthFormState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

// Kullanıcı bulunamasa da bcrypt süresi harcansın diye (zamanlama farkını azaltır).
const DUMMY_HASH = bcrypt.hashSync("kroma-dummy-password", 12);

function pickValues(formData: FormData, keys: string[]) {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
}

export async function register(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = pickValues(formData, ["name", "username", "email"]);
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors, values };
  }
  const { name, username, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true, username: true },
  });
  if (existing) {
    return {
      fieldErrors: existing.username === username
        ? { username: ["Bu kullanıcı adı alınmış"] }
        : { email: ["Bu e-posta ile zaten bir hesap var"] },
      values,
    };
  }

  let userId: string;
  try {
    const user = await prisma.user.create({
      data: { name, username, email, password: await bcrypt.hash(password, 12) },
      select: { id: true },
    });
    userId = user.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { error: "Bu kullanıcı adı veya e-posta zaten kullanımda.", values };
    }
    throw e;
  }

  await createSession(userId);
  redirect("/");
}

export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = pickValues(formData, ["identifier"]);
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors, values };
  }
  const { identifier, password } = parsed.data;

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
    select: { id: true, password: true },
  });

  const ok = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !ok) {
    return { error: "E-posta/kullanıcı adı veya şifre hatalı.", values };
  }

  await createSession(user.id);
  const redirectTo = formData.get("redirectTo") === "/studio" ? "/studio" : "/";
  redirect(redirectTo);
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
