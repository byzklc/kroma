import Link from "next/link";
import { CalendarClock, Image as ImageIcon, Sparkles } from "lucide-react";
import { remainingLabel } from "@/lib/dates";

type ChallengeCardData = {
  id: string;
  title: string;
  description: string;
  endsAt: Date;
  isOfficial: boolean;
  creator: { username: string };
  _count: { artworks: number };
};

export function ChallengeCard({ challenge }: { challenge: ChallengeCardData }) {
  const label = remainingLabel(challenge.endsAt);
  const ended = label === "Sona erdi";
  return (
    <Link
      href={`/challenges/${challenge.id}`}
      className="group flex flex-col rounded-2xl border border-border bg-surface p-5 transition hover:border-primary/50"
    >
      <h3 className="font-semibold leading-snug group-hover:text-primary">{challenge.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted">{challenge.description}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-xs text-muted">
        <span className={`inline-flex items-center gap-1.5 ${ended ? "" : "text-sky"}`}>
          <CalendarClock className="size-3.5" />
          {label}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ImageIcon className="size-3.5" />
          {challenge._count.artworks} çizim
        </span>
        <span>@{challenge.creator.username}</span>
      </div>
    </Link>
  );
}

export function OfficialChallengeCard({ challenge }: { challenge: ChallengeCardData }) {
  const label = remainingLabel(challenge.endsAt);
  return (
    <Link
      href={`/challenges/${challenge.id}`}
      className="relative block overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/15 via-surface to-lilac/10 p-6 transition hover:border-primary sm:p-8"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
        <Sparkles className="size-3.5" />
        Haftanın Resmi Teması
      </span>
      <h2 className="mt-4 text-2xl font-bold sm:text-3xl">{challenge.title}</h2>
      <p className="mt-2 max-w-2xl text-sm text-foreground/80">{challenge.description}</p>
      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
        <span className="inline-flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3.5 py-2 font-semibold text-primary">
          <CalendarClock className="size-4" />
          {label}
        </span>
        <span className="text-muted">{challenge._count.artworks} çizim gönderildi</span>
      </div>
    </Link>
  );
}
