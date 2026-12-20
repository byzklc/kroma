"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { commentSchema } from "@/lib/validations/content";
import type { FormState } from "@/app/actions/artworks";

export async function addComment(
  artworkId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = commentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const artwork = await prisma.artwork.findUnique({ where: { id: artworkId }, select: { id: true } });
  if (!artwork) return { error: "Çizim bulunamadı." };

  await prisma.comment.create({
    data: { content: parsed.data.content, authorId: user.id, artworkId },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateComment(
  commentId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = commentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const { count } = await prisma.comment.updateMany({
    where: { id: commentId, authorId: user.id },
    data: { content: parsed.data.content },
  });
  if (count === 0) return { error: "Bu yorumu düzenleme yetkin yok." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteComment(commentId: string) {
  const user = await requireUser();
  await prisma.comment.deleteMany({ where: { id: commentId, authorId: user.id } });
  revalidatePath("/", "layout");
}
