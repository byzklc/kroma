import Link from "next/link";
import { CATEGORY_STYLES } from "@/lib/categories";

export type ArtworkCardData = {
  id: string;
  title: string;
  imageUrl: string;
  category: string;
  author: { username: string; name: string };
  _count?: { comments: number };
};

export function CategoryBadge({ category }: { category: string }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${CATEGORY_STYLES[category] ?? "bg-border text-muted"}`}>
      {category}
    </span>
  );
}

export function ArtworkCard({ artwork }: { artwork: ArtworkCardData }) {
  return (
    <article className="group mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-border bg-surface transition hover:border-primary/50">
      <Link href={`/artwork/${artwork.id}`} className="block overflow-hidden bg-background">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artwork.imageUrl}
          alt={artwork.title}
          loading="lazy"
          className="w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      </Link>
      <div className="space-y-2 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/artwork/${artwork.id}`} className="font-semibold leading-snug hover:text-primary">
            {artwork.title}
          </Link>
          <CategoryBadge category={artwork.category} />
        </div>
        <div className="flex items-center justify-between text-xs text-muted">
          <Link href={`/profile/${artwork.author.username}`} className="hover:text-primary">
            @{artwork.author.username}
          </Link>
          {artwork._count && <span>{artwork._count.comments} yorum</span>}
        </div>
      </div>
    </article>
  );
}
