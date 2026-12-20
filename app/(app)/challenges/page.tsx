import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ChallengeCard, OfficialChallengeCard } from "@/components/challenge-cards";
import { ChallengeFormModal } from "@/components/challenge-form-modal";

const include = {
  creator: { select: { username: true } },
  _count: { select: { artworks: true } },
} as const;

export default async function ChallengesPage() {
  await requireUser();
  const now = new Date();

  // Aktif resmi tema; yoksa en son resmi challenge.
  const official =
    (await prisma.challenge.findFirst({
      where: { isOfficial: true, endsAt: { gt: now } },
      orderBy: { endsAt: "asc" },
      include,
    })) ??
    (await prisma.challenge.findFirst({
      where: { isOfficial: true },
      orderBy: { endsAt: "desc" },
      include,
    }));

  const community = await prisma.challenge.findMany({
    where: { isOfficial: false },
    orderBy: { createdAt: "desc" },
    include,
  });
  const active = community.filter((c) => c.endsAt > now);
  const ended = community.filter((c) => c.endsAt <= now);

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div>
        <h1 className="text-2xl font-bold">Challenge</h1>
        <p className="text-sm text-muted">Temalı yarışmalara katıl veya kendi challenge&apos;ını başlat.</p>
      </div>

      {official ? (
        <OfficialChallengeCard challenge={official} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">
          Şu an resmi bir tema yok.
        </div>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Topluluk Challenge&apos;ları</h2>
          <ChallengeFormModal />
        </div>

        {active.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
            Aktif topluluk challenge&apos;ı yok. İlkini sen oluştur!
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {active.map((c) => (
              <ChallengeCard key={c.id} challenge={c} />
            ))}
          </div>
        )}

        {ended.length > 0 && (
          <>
            <h3 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-muted">Sona erenler</h3>
            <div className="grid gap-4 opacity-70 sm:grid-cols-2">
              {ended.map((c) => (
                <ChallengeCard key={c.id} challenge={c} />
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
