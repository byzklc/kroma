import Link from "next/link";
import { CATEGORIES, isCategory } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ArtworkCard } from "@/components/artwork-card";
import { ArtworkFormModal } from "@/components/artwork-form-modal";
import { PollsPanel } from "@/components/polls-panel";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const { category: raw } = await searchParams;
  const category = isCategory(raw) ? raw : undefined;
  const user = await requireUser();

  const artworks = await prisma.artwork.findMany({
    where: category ? { category } : undefined,
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      author: { select: { username: true, name: true } },
      _count: { select: { comments: true } },
    },
  });

  const filters = [{ label: "Tümü", value: undefined }, ...CATEGORIES.map((c) => ({ label: c, value: c }))];

  return (
    <div className="mx-auto grid max-w-7xl gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <section>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Keşfet</h1>
            <p className="text-sm text-muted">Topluluktan en yeni çizimler.</p>
          </div>
          <ArtworkFormModal />
        </div>

        <nav aria-label="Kategori filtresi" className="mb-6 flex flex-wrap gap-2">
          {filters.map((f) => {
            const active = f.value === category;
            return (
              <Link
                key={f.label}
                href={f.value ? `/?category=${encodeURIComponent(f.value)}` : "/"}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-muted hover:border-primary/60 hover:text-foreground"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>

        {artworks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted">
            Bu kategoride henüz çizim yok.
          </div>
        ) : (
          <div className="columns-1 gap-4 sm:columns-2 2xl:columns-3">
            {artworks.map((a) => (
              <ArtworkCard key={a.id} artwork={a} />
            ))}
          </div>
        )}
      </section>

      <aside className="xl:sticky xl:top-8 xl:self-start">
        <PollsPanel userId={user.id} />
      </aside>
    </div>
  );
}
