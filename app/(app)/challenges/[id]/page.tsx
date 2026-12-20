import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { remainingLabel, toDateInput } from "@/lib/dates";
import { deleteChallenge } from "@/app/actions/challenges";
import { ArtworkCard } from "@/components/artwork-card";
import { ArtworkFormModal } from "@/components/artwork-form-modal";
import { ChallengeFormModal } from "@/components/challenge-form-modal";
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
          author: { select: { username: true, name: true } },
          _count: { select: { comments: true } },
        },
      },
    },
  });
  if (!challenge) notFound();

  const now = new Date();
  const ended = challenge.endsAt <= now;
  const isOwner = challenge.creatorId === user.id;

  return (
    <div className="mx-auto max-w-6xl">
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

      <h2 className="mb-4 mt-10 text-lg font-semibold">Gönderilen Çizimler ({challenge.artworks.length})</h2>
      {challenge.artworks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted">
          Henüz çizim gönderilmedi. İlk gönderen sen ol!
        </div>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {challenge.artworks.map((a) => (
            <ArtworkCard key={a.id} artwork={a} />
          ))}
        </div>
      )}
    </div>
  );
}
