import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { deleteArtwork } from "@/app/actions/artworks";
import { ArtworkFormModal } from "@/components/artwork-form-modal";
import { CategoryBadge } from "@/components/artwork-card";
import { CommentForm, CommentItem } from "@/components/comments";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";

export default async function ArtworkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const artwork = await prisma.artwork.findUnique({
    where: { id },
    include: {
      author: { select: { username: true, name: true, avatarUrl: true } },
      challenge: { select: { title: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { username: true, name: true, avatarUrl: true } } },
      },
    },
  });
  if (!artwork) notFound();

  const isOwner = artwork.authorId === user.id;

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/" className="mb-5 inline-flex items-center gap-2 text-sm text-muted hover:text-primary">
        <ArrowLeft className="size-4" />
        Keşfet&apos;e dön
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={artwork.imageUrl} alt={artwork.title} className="max-h-[80vh] w-full object-contain" />
        </div>

        <div className="space-y-6">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={artwork.category} />
              {artwork.challenge && (
                <span className="rounded-full bg-lilac/15 px-2.5 py-0.5 text-[11px] font-medium text-lilac">
                  {artwork.challenge.title}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold leading-tight">{artwork.title}</h1>
            <Link href={`/profile/${artwork.author.username}`} className="inline-flex items-center gap-2 text-sm hover:text-primary">
              {artwork.author.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={artwork.author.avatarUrl} alt="" className="size-8 rounded-full object-cover" />
              ) : (
                <span className="flex size-8 items-center justify-center rounded-full bg-lilac/20 font-semibold text-lilac">
                  {artwork.author.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="font-medium">{artwork.author.name}</span>
              <span className="text-muted">@{artwork.author.username}</span>
            </Link>
            {artwork.description && (
              <p className="whitespace-pre-wrap text-sm text-foreground/90">{artwork.description}</p>
            )}
            <p className="text-xs text-muted">
              {artwork.createdAt.toLocaleDateString("tr-TR", { dateStyle: "long" })}
            </p>

            {isOwner && (
              <div className="flex flex-wrap gap-2 pt-1">
                <ArtworkFormModal
                  artwork={{
                    id: artwork.id,
                    title: artwork.title,
                    description: artwork.description,
                    imageUrl: artwork.imageUrl,
                    category: artwork.category,
                  }}
                />
                <form action={deleteArtwork.bind(null, artwork.id)}>
                  <ConfirmDeleteButton message="Bu çizim kalıcı olarak silinsin mi?" label="Sil" />
                </form>
              </div>
            )}
          </header>

          <section className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="mb-4 text-base font-semibold">Yorumlar ({artwork.comments.length})</h2>
            <CommentForm artworkId={artwork.id} />
            <ul className="mt-5 space-y-5">
              {artwork.comments.map((c) => (
                <CommentItem
                  key={c.id}
                  comment={{
                    id: c.id,
                    content: c.content,
                    createdAt: c.createdAt.toISOString(),
                    author: c.author,
                    isMine: c.authorId === user.id,
                  }}
                />
              ))}
              {artwork.comments.length === 0 && <li className="text-sm text-muted">İlk yorumu sen yaz.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
