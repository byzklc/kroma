"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { artworkSchema } from "@/lib/validations/content";

export type FormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

function parseArtwork(formData: FormData) {
  const raw = Object.fromEntries(formData);
  return artworkSchema.safeParse({
    ...raw,
    description: String(raw.description ?? "").trim() || undefined,
  });
}

export async function createArtwork(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseArtwork(formData);
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const challengeId = String(formData.get("challengeId") ?? "") || null;
  if (challengeId) {
    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId },
      select: { endsAt: true },
    });
    if (!challenge) return { error: "Challenge bulunamadı." };
    if (challenge.endsAt < new Date()) return { error: "Bu challenge sona erdi, çizim gönderilemez." };
  }

  await prisma.artwork.create({
    data: {
      ...parsed.data,
      description: parsed.data.description ?? null,
      authorId: user.id,
      challengeId,
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateArtwork(
  artworkId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseArtwork(formData);
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const { count } = await prisma.artwork.updateMany({
    where: { id: artworkId, authorId: user.id },
    data: { ...parsed.data, description: parsed.data.description ?? null },
  });
  if (count === 0) return { error: "Bu çizimi düzenleme yetkin yok." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteArtwork(artworkId: string) {
  const user = await requireUser();
  await prisma.artwork.deleteMany({ where: { id: artworkId, authorId: user.id } });
  revalidatePath("/", "layout");
  redirect("/");
}
