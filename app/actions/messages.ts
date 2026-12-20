"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import type { FormState } from "@/app/actions/artworks";

const contentSchema = z.object({
  content: z.string().trim().min(1, "Mesaj boş olamaz").max(2000, "Mesaj en fazla 2000 karakter"),
});

export async function sendMessage(
  receiverId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  if (receiverId === user.id) return { error: "Kendine mesaj gönderemezsin." };

  const parsed = contentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const receiver = await prisma.user.findUnique({ where: { id: receiverId }, select: { id: true } });
  if (!receiver) return { error: "Kullanıcı bulunamadı." };

  await prisma.message.create({
    data: { content: parsed.data.content, senderId: user.id, receiverId },
  });
  revalidatePath("/messages");
  return { ok: true };
}

export async function updateMessage(
  messageId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = contentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const { count } = await prisma.message.updateMany({
    where: { id: messageId, senderId: user.id },
    data: { content: parsed.data.content },
  });
  if (count === 0) return { error: "Bu mesajı düzenleme yetkin yok." };

  revalidatePath("/messages");
  return { ok: true };
}

export async function deleteMessage(messageId: string) {
  const user = await requireUser();
  await prisma.message.deleteMany({ where: { id: messageId, senderId: user.id } });
  revalidatePath("/messages");
}
