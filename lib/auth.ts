import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/session";

export type CurrentUser = {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarUrl: string | null;
};

/** Giriş yapmış kullanıcıyı döner, yoksa null. Aynı istek içinde tekrar sorgulanmaz. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = await getSessionUserId();
  if (!userId) return null;

  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, username: true, email: true, avatarUrl: true },
  });
});

/** Giriş zorunlu sayfalar/aksiyonlar için. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
