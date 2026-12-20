"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { challengeSchema } from "@/lib/validations/content";
import type { FormState } from "@/app/actions/artworks";

export async function createChallenge(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = challengeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  if (parsed.data.endsAt <= new Date()) {
    return { fieldErrors: { endsAt: ["Bitiş tarihi gelecekte olmalı"] } };
  }

  // isOfficial istemciden asla alınmaz; topluluk challenge'ları her zaman false.
  const challenge = await prisma.challenge.create({
    data: { ...parsed.data, isOfficial: false, creatorId: user.id },
    select: { id: true },
  });
  revalidatePath("/", "layout");
  redirect(`/challenges/${challenge.id}`);
}

export async function updateChallenge(
  challengeId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = challengeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const { count } = await prisma.challenge.updateMany({
    where: { id: challengeId, creatorId: user.id },
    data: parsed.data,
  });
  if (count === 0) return { error: "Bu challenge'ı düzenleme yetkin yok." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteChallenge(challengeId: string) {
  const user = await requireUser();
  // Çizimler silinmez; challengeId alanı SetNull ile boşalır.
  await prisma.challenge.deleteMany({ where: { id: challengeId, creatorId: user.id } });
  revalidatePath("/", "layout");
  redirect("/challenges");
}
