import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { remainingLabel, toDateInput } from "@/lib/dates";
import { deleteChallenge } from "@/app/actions/challenges";
import { ArtworkFormModal } from "@/components/artwork-form-modal";
import { ChallengeFormModal } from "@/components/challenge-form-modal";
import { ChallengeSplitView } from "@/components/challenge-split-view";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";

export default async function ChallengeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const challenge = await prisma.challenge.findUnique({
    where: { id },
    include: {
      creator: { select: { username: true, name: true } },
      artworks: {
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { username: true, name: true, avatarUrl: true } },
          _count: { select: { comments: true } },
        },
      },
      matches: {
        orderBy: [{ round: "asc" }, { matchIndex: "asc" }],
        include: {
          votes: { select: { userId: true, artworkId: true } },
        },
      },
    },
  });
  if (!challenge) notFound();

  const now = new Date();
  const ended = challenge.endsAt <= now;
  const isOwner = challenge.creatorId === user.id;

  const artworkItems = challenge.artworks.map((a) => ({
    id: a.id,
    title: a.title,
    description: a.description,
    imageUrl: a.imageUrl,
    category: a.category,
    commentCount: a._count.comments,
    author: a.author,
  }));

  const matchItems = challenge.matches.map((m) => {
    let votesA = 0;
    let votesB = 0;
    let myVoteArtworkId: string | null = null;
    for (const v of m.votes) {
      if (v.artworkId === m.artworkAId) votesA++;
      else if (v.artworkId === m.artworkBId) votesB++;
      if (v.userId === user.id) myVoteArtworkId = v.artworkId;
    }
    return {
      id: m.id,
      round: m.round,
      matchIndex: m.matchIndex,
      artworkAId: m.artworkAId,
      artworkBId: m.artworkBId,
      winnerArtworkId: m.winnerArtworkId,
      votesA,
      votesB,
      myVoteArtworkId,
    };
  });

  return (
    <div className="mx-auto max-w-7xl">
      <Link href="/challenges" className="mb-5 inline-flex items-center gap-2 text-sm text-muted hover:text-primary">
        <ArrowLeft className="size-4" />
        Challenge&apos;lara dön
      </Link>

      <header
        className={`rounded-2xl border p-6 sm:p-8 ${
          challenge.isOfficial
            ? "border-primary/40 bg-gradient-to-br from-primary/15 via-surface to-lilac/10"
            : "border-border bg-surface"
        }`}
      >
        {challenge.isOfficial && (
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            <Sparkles className="size-3.5" />
            Resmi Tema
          </span>
        )}
        <h1 className="text-2xl font-bold sm:text-3xl">{challenge.title}</h1>
        <p className="mt-3 max-w-3xl whitespace-pre-wrap text-sm text-foreground/85">{challenge.description}</p>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          <span className={`inline-flex items-center gap-2 font-semibold ${ended ? "text-muted" : "text-primary"}`}>
            <CalendarClock className="size-4" />
            {remainingLabel(challenge.endsAt, now)}
          </span>
          <span>Bitiş: {challenge.endsAt.toLocaleDateString("tr-TR", { dateStyle: "long" })}</span>
          <span>
            Oluşturan:{" "}
            <Link href={`/profile/${challenge.creator.username}`} className="hover:text-primary">
              @{challenge.creator.username}
            </Link>
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {ended ? (
            <span className="rounded-xl border border-border px-4 py-2.5 text-sm text-muted">
              Bu challenge sona erdi, yeni çizim gönderilemez.
            </span>
          ) : (
            <ArtworkFormModal challengeId={challenge.id} label="Bu Challenge'a Çizim Gönder" />
          )}

          {isOwner && (
            <>
              <ChallengeFormModal
                challenge={{
                  id: challenge.id,
                  title: challenge.title,
                  description: challenge.description,
                  endsAtDate: toDateInput(challenge.endsAt),
                }}
              />
              <form action={deleteChallenge.bind(null, challenge.id)}>
                <ConfirmDeleteButton
                  message="Challenge silinsin mi? Gönderilen çizimler silinmez, sadece challenge ile bağları kopar."
                  label="Sil"
                />
              </form>
            </>
          )}
        </div>
      </header>

      <ChallengeSplitView
        challengeId={challenge.id}
        isOwner={isOwner}
        tournamentRound={challenge.tournamentRound}
        winnerArtworkId={challenge.winnerArtworkId}
        artworks={artworkItems}
        matches={matchItems}
      />
    </div>
  );
}
