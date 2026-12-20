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

function buildRoundPairs(challengeId: string, round: number, artworkIds: string[]) {
  const rows: {
    challengeId: string;
    round: number;
    matchIndex: number;
    artworkAId: string;
    artworkBId: string | null;
    winnerArtworkId: string | null;
  }[] = [];

  for (let i = 0; i < artworkIds.length; i += 2) {
    const a = artworkIds[i];
    const b = artworkIds[i + 1] ?? null;
    rows.push({
      challengeId,
      round,
      matchIndex: Math.floor(i / 2),
      artworkAId: a,
      artworkBId: b,
      winnerArtworkId: b === null ? a : null,
    });
  }
  return rows;
}

/** Challenge sahibi için 1. Tur eşleşmelerini oluşturup oylamayı başlatır. */
export async function startChallengeVoting(challengeId: string) {
  const user = await requireUser();
  const challenge = await prisma.challenge.findFirst({
    where: { id: challengeId, creatorId: user.id },
    include: {
      artworks: { orderBy: { createdAt: "asc" }, select: { id: true } },
    },
  });
  if (!challenge || challenge.artworks.length < 2) return;

  const pairs = buildRoundPairs(
    challenge.id,
    1,
    challenge.artworks.map((a) => a.id),
  );

  await prisma.$transaction([
    prisma.challengeMatch.deleteMany({ where: { challengeId: challenge.id } }),
    prisma.challengeMatch.createMany({ data: pairs }),
    prisma.challenge.update({
      where: { id: challenge.id },
      data: { tournamentRound: 1, winnerArtworkId: null },
    }),
  ]);

  revalidatePath(`/challenges/${challenge.id}`);
}

/** Aktif eşleşmede oy verir veya mevcut oyu diğer çizime geçirir. */
export async function voteChallengeMatch(matchId: string, artworkId: string) {
  const user = await requireUser();
  const match = await prisma.challengeMatch.findUnique({
    where: { id: matchId },
    select: {
      id: true,
      challengeId: true,
      round: true,
      artworkAId: true,
      artworkBId: true,
      winnerArtworkId: true,
      challenge: { select: { tournamentRound: true, winnerArtworkId: true } },
    },
  });
  if (!match) return;
  if (match.challenge.winnerArtworkId || match.round !== match.challenge.tournamentRound) return;
  if (match.winnerArtworkId || !match.artworkBId) return;
  if (artworkId !== match.artworkAId && artworkId !== match.artworkBId) return;

  await prisma.challengeVote.upsert({
    where: { matchId_userId: { matchId: match.id, userId: user.id } },
    update: { artworkId },
    create: { matchId: match.id, userId: user.id, artworkId },
  });

  revalidatePath(`/challenges/${match.challengeId}`);
}

/** Aktif turu bitirir, kazananları belirler; tek kazanan kaldıysa turnuvayı sonlandırır. */
export async function advanceChallengeRound(challengeId: string) {
  const user = await requireUser();
  const challenge = await prisma.challenge.findFirst({
    where: { id: challengeId, creatorId: user.id },
    select: { id: true, tournamentRound: true, winnerArtworkId: true },
  });
  if (!challenge || challenge.tournamentRound < 1 || challenge.winnerArtworkId) return;

  const currentMatches = await prisma.challengeMatch.findMany({
    where: { challengeId: challenge.id, round: challenge.tournamentRound },
    orderBy: { matchIndex: "asc" },
    include: { votes: { select: { artworkId: true } } },
  });
  if (currentMatches.length === 0) return;

  const winners: string[] = [];
  const updates: { id: string; winnerArtworkId: string }[] = [];

  for (const m of currentMatches) {
    if (m.winnerArtworkId) {
      winners.push(m.winnerArtworkId);
      continue;
    }
    let votesA = 0;
    let votesB = 0;
    for (const v of m.votes) {
      if (v.artworkId === m.artworkAId) votesA++;
      else if (v.artworkId === m.artworkBId) votesB++;
    }
    const winnerId = m.artworkBId && votesB > votesA ? m.artworkBId : m.artworkAId;
    winners.push(winnerId);
    updates.push({ id: m.id, winnerArtworkId: winnerId });
  }

  await prisma.$transaction(async (tx) => {
    for (const u of updates) {
      await tx.challengeMatch.update({
        where: { id: u.id },
        data: { winnerArtworkId: u.winnerArtworkId },
      });
    }

    if (winners.length <= 1) {
      await tx.challenge.update({
        where: { id: challenge.id },
        data: { winnerArtworkId: winners[0] ?? null },
      });
    } else {
      const nextRound = challenge.tournamentRound + 1;
      const nextPairs = buildRoundPairs(challenge.id, nextRound, winners);
      await tx.challengeMatch.createMany({ data: nextPairs });
      await tx.challenge.update({
        where: { id: challenge.id },
        data: { tournamentRound: nextRound },
      });
    }
  });

  revalidatePath(`/challenges/${challenge.id}`);
}
