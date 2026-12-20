"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function toggleFollow(targetUserId: string) {
  const user = await requireUser();
  if (user.id === targetUserId) return;

  const target = await prisma.user.findUnique({ where: { id: targetUserId }, select: { id: true } });
  if (!target) return;

  const key = { followerId_followingId: { followerId: user.id, followingId: targetUserId } };
  const existing = await prisma.follow.findUnique({ where: key, select: { id: true } });
  if (existing) {
    await prisma.follow.deleteMany({ where: { followerId: user.id, followingId: targetUserId } });
  } else {
    await prisma.follow.upsert({
      where: key,
      update: {},
      create: { followerId: user.id, followingId: targetUserId },
    });
  }
  revalidatePath("/", "layout");
}
