import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, UserCheck, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { toggleFollow } from "@/app/actions/social";
import { ArtworkCard } from "@/components/artwork-card";
import { ArtworkFormModal } from "@/components/artwork-form-modal";

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const me = await requireUser();

  const profile = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      id: true,
      name: true,
      username: true,
      bio: true,
      avatarUrl: true,
      createdAt: true,
      _count: { select: { followers: true, following: true, artworks: true } },
      artworks: {
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { username: true, name: true } },
          _count: { select: { comments: true } },
        },
      },
    },
  });
  if (!profile) notFound();

  const isMe = profile.id === me.id;
  const isFollowing = isMe
    ? false
    : !!(await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId: me.id, followingId: profile.id } },
        select: { id: true },
      }));

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-col gap-6 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-center">
        {profile.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatarUrl} alt="" className="size-28 shrink-0 rounded-full border-2 border-primary/60 object-cover" />
        ) : (
          <span className="flex size-28 shrink-0 items-center justify-center rounded-full bg-lilac/20 text-4xl font-bold text-lilac">
            {profile.name.charAt(0).toUpperCase()}
          </span>
        )}

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h1 className="text-2xl font-bold">{profile.name}</h1>
            <p className="text-sm text-muted">@{profile.username}</p>
          </div>
          {profile.bio && <p className="max-w-xl whitespace-pre-wrap text-sm text-foreground/90">{profile.bio}</p>}

          <dl className="flex gap-6 text-sm">
            <Stat label="Çizim" value={profile._count.artworks} />
            <Stat label="Takipçi" value={profile._count.followers} />
            <Stat label="Takip" value={profile._count.following} />
          </dl>
        </div>

        <div className="flex flex-wrap gap-2 sm:flex-col">
          {isMe ? (
            <ArtworkFormModal />
          ) : (
            <>
              <form action={toggleFollow.bind(null, profile.id)}>
                <button
                  type="submit"
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    isFollowing
                      ? "border border-border text-foreground hover:border-orange hover:text-orange"
                      : "bg-primary text-primary-foreground hover:brightness-110"
                  }`}
                >
                  {isFollowing ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
                  {isFollowing ? "Takibi Bırak" : "Takip Et"}
                </button>
              </form>
              <Link
                href={`/messages?user=${profile.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:border-primary hover:text-primary"
              >
                <MessageCircle className="size-4" />
                Mesaj Gönder
              </Link>
            </>
          )}
        </div>
      </header>

      <h2 className="mb-4 mt-10 text-lg font-semibold">Portfolyo</h2>
      {profile.artworks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted">
          Henüz paylaşılmış çizim yok.
        </div>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {profile.artworks.map((a) => (
            <ArtworkCard key={a.id} artwork={a} />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dd className="text-lg font-bold">{value}</dd>
      <dt className="text-xs text-muted">{label}</dt>
    </div>
  );
}
