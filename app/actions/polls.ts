"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { pollSchema } from "@/lib/validations/content";
import type { FormState } from "@/app/actions/artworks";

export async function createPoll(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const options = formData
    .getAll("options")
    .map((o) => String(o).trim())
    .filter(Boolean);
  const parsed = pollSchema.safeParse({ question: formData.get("question"), options });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  await prisma.poll.create({
    data: {
      question: parsed.data.question,
      authorId: user.id,
      options: { create: parsed.data.options.map((text) => ({ text })) },
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Oy ver / oyu değiştir. Aynı seçeneğe tekrar basmak oyu geri alır. */
export async function votePoll(optionId: string) {
  const user = await requireUser();
  const option = await prisma.pollOption.findUnique({
    where: { id: optionId },
    select: { id: true, pollId: true },
  });
  if (!option) return;

  await prisma.$transaction(async (tx) => {
    const existing = await tx.pollVote.findMany({
      where: { userId: user.id, option: { pollId: option.pollId } },
      select: { id: true, optionId: true },
    });
    const sameChoice = existing.some((v) => v.optionId === option.id);
    if (existing.length) {
      await tx.pollVote.deleteMany({ where: { id: { in: existing.map((v) => v.id) } } });
    }
    if (!sameChoice) {
      await tx.pollVote.create({ data: { userId: user.id, optionId: option.id } });
    }
  });
  revalidatePath("/", "layout");
}

export async function deletePoll(pollId: string) {
  const user = await requireUser();
  await prisma.poll.deleteMany({ where: { id: pollId, authorId: user.id } });
  revalidatePath("/", "layout");
}
