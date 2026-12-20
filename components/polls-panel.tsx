import { Check } from "lucide-react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { votePoll, deletePoll } from "@/app/actions/polls";
import { CreatePollForm } from "@/components/create-poll-form";
import { ConfirmDeleteButton } from "@/components/confirm-delete-button";

export async function PollsPanel({ userId }: { userId: string }) {
  const polls = await prisma.poll.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    include: {
      author: { select: { username: true } },
      options: {
        orderBy: { id: "asc" },
        include: { _count: { select: { votes: true } } },
      },
    },
  });

  const myVotes = await prisma.pollVote.findMany({
    where: { userId, option: { pollId: { in: polls.map((p) => p.id) } } },
    select: { optionId: true },
  });
  const mine = new Set(myVotes.map((v) => v.optionId));

  return (
    <section className="rounded-2xl border border-border bg-surface p-4">
      <h2 className="mb-3 text-base font-semibold">Topluluk Anketleri</h2>
      <CreatePollForm />

      <div className="mt-4 space-y-4">
        {polls.length === 0 && <p className="text-sm text-muted">Henüz anket yok. İlk anketi sen aç!</p>}

        {polls.map((poll) => {
          const total = poll.options.reduce((s, o) => s + o._count.votes, 0);
          return (
            <div key={poll.id} className="rounded-xl border border-border bg-background/40 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium leading-snug">{poll.question}</p>
                {poll.authorId === userId && (
                  <form action={deletePoll.bind(null, poll.id)}>
                    <ConfirmDeleteButton iconOnly message="Anket silinsin mi?" label="Anketi sil" />
                  </form>
                )}
              </div>

              <ul className="mt-3 space-y-2">
                {poll.options.map((o) => {
                  const pct = total ? Math.round((o._count.votes / total) * 100) : 0;
                  const selected = mine.has(o.id);
                  return (
                    <li key={o.id}>
                      <form action={votePoll.bind(null, o.id)}>
                        <button
                          type="submit"
                          aria-pressed={selected}
                          className={`relative block w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-sm transition ${
                            selected ? "border-primary" : "border-border hover:border-primary/60"
                          }`}
                        >
                          <span
                            aria-hidden
                            className={`absolute inset-y-0 left-0 ${selected ? "bg-primary/25" : "bg-lilac/15"}`}
                            style={{ width: `${pct}%` }}
                          />
                          <span className="relative flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5">
                              {selected && <Check className="size-4 text-primary" />}
                              {o.text}
                            </span>
                            <span className="text-xs text-muted">
                              %{pct} · {o._count.votes}
                            </span>
                          </span>
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-xs text-muted">
                {total} oy ·{" "}
                <Link href={`/profile/${poll.author.username}`} className="hover:text-primary">
                  @{poll.author.username}
                </Link>
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
