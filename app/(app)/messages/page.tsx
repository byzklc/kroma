import Link from "next/link";
import { ArrowLeft, Briefcase } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { Avatar } from "@/components/avatar";
import { ChatThread } from "@/components/messages/chat-thread";
import { NewChatSearch } from "@/components/messages/new-chat-search";
import { Poller } from "@/components/messages/poller";

const timeFmt = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" });
const dateFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" });
const fullFmt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function isToday(d: Date, now: Date) {
  return d.toDateString() === now.toDateString();
}

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string | string[] }>;
}) {
  const me = await requireUser();
  const { user: rawUser } = await searchParams;
  const partnerId = typeof rawUser === "string" && rawUser !== me.id ? rawUser : undefined;

  const partner = partnerId
    ? await prisma.user.findUnique({
        where: { id: partnerId },
        select: { id: true, name: true, username: true, avatarUrl: true },
      })
    : null;

  // Konuşma açıldı: bu kişiden gelen okunmamış mesajları okundu yap.
  if (partner) {
    await prisma.message.updateMany({
      where: { senderId: partner.id, receiverId: me.id, isRead: false },
      data: { isRead: true },
    });
  }

  const [recent, unreadGroups, people, thread] = await Promise.all([
    prisma.message.findMany({
      where: { OR: [{ senderId: me.id }, { receiverId: me.id }] },
      orderBy: { createdAt: "desc" },
      take: 1000,
      include: {
        sender: { select: { id: true, name: true, username: true, avatarUrl: true } },
        receiver: { select: { id: true, name: true, username: true, avatarUrl: true } },
      },
    }),
    prisma.message.groupBy({
      by: ["senderId"],
      where: { receiverId: me.id, isRead: false },
      _count: { _all: true },
    }),
    prisma.user.findMany({
      where: { id: { not: me.id } },
      orderBy: { name: "asc" },
      take: 300,
      select: { id: true, name: true, username: true, avatarUrl: true },
    }),
    partner
      ? prisma.message.findMany({
          where: {
            OR: [
              { senderId: me.id, receiverId: partner.id },
              { senderId: partner.id, receiverId: me.id },
            ],
          },
          orderBy: { createdAt: "asc" },
          take: 500,
        })
      : Promise.resolve([]),
  ]);

  const unread = new Map(unreadGroups.map((g) => [g.senderId, g._count._all]));

  // Konuşmaları kişiye göre grupla (mesajlar yeniden eskiye sıralı → ilk görülen = son mesaj).
  const conversations = new Map<
    string,
    { person: { id: string; name: string; username: string; avatarUrl: string | null }; last: (typeof recent)[number] | null }
  >();
  for (const m of recent) {
    const person = m.senderId === me.id ? m.receiver : m.sender;
    if (!conversations.has(person.id)) conversations.set(person.id, { person, last: m });
  }
  if (partner && !conversations.has(partner.id)) {
    conversations.set(partner.id, { person: partner, last: null });
  }
  const list = [...conversations.values()].sort((a, b) => {
    if (partner && a.person.id === partner.id && !a.last) return -1;
    if (partner && b.person.id === partner.id && !b.last) return 1;
    return 0;
  });

  const now = new Date();

  return (
    <div className="mx-auto h-[calc(100dvh-9.5rem)] max-w-6xl md:h-[calc(100dvh-5rem)]">
      <Poller intervalMs={6000} />
      <div className="grid h-full overflow-hidden rounded-2xl border border-border bg-surface md:grid-cols-[20rem_minmax(0,1fr)]">
        {/* Sol: konuşma listesi */}
        <section className={`${partner ? "hidden md:flex" : "flex"} min-h-0 flex-col border-border md:border-r`}>
          <div className="space-y-3 border-b border-border p-4">
            <h1 className="text-lg font-bold">Mesajlar</h1>
            <NewChatSearch people={people} />
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {list.length === 0 && (
              <li className="p-6 text-center text-sm text-muted">Henüz sohbet yok. Yukarıdan birini ara!</li>
            )}
            {list.map(({ person, last }) => {
              const active = partner?.id === person.id;
              const count = unread.get(person.id) ?? 0;
              return (
                <li key={person.id}>
                  <Link
                    href={`/messages?user=${person.id}`}
                    aria-current={active ? "true" : undefined}
                    className={`flex items-center gap-3 px-4 py-3 transition ${
                      active ? "bg-primary/10" : "hover:bg-background/60"
                    }`}
                  >
                    <Avatar name={person.name} avatarUrl={person.avatarUrl} className="size-11" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-semibold">{person.name}</span>
                        {last && (
                          <span className="shrink-0 text-[11px] text-muted">
                            {isToday(last.createdAt, now) ? timeFmt.format(last.createdAt) : dateFmt.format(last.createdAt)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`truncate text-xs ${count ? "font-medium text-foreground" : "text-muted"}`}>
                          {last ? `${last.senderId === me.id ? "Sen: " : ""}${last.content}` : "Yeni sohbet"}
                        </span>
                        {count > 0 && (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                            {count}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Sağ: sohbet */}
        <section className={`${partner ? "flex" : "hidden md:flex"} min-h-0 min-w-0 flex-col`}>
          {partner ? (
            <>
              <header className="flex items-center gap-3 border-b border-border px-4 py-3">
                <Link href="/messages" aria-label="Geri" className="rounded-lg p-1.5 text-muted hover:text-foreground md:hidden">
                  <ArrowLeft className="size-5" />
                </Link>
                <Link href={`/profile/${partner.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={partner.name} avatarUrl={partner.avatarUrl} className="size-10" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{partner.name}</p>
                    <p className="truncate text-xs text-muted">@{partner.username}</p>
                  </div>
                </Link>
                <Link
                  href={`/studio?new=1&client=${encodeURIComponent(partner.name)}&contact=${encodeURIComponent("@" + partner.username)}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium transition hover:border-primary hover:text-primary"
                >
                  <Briefcase className="size-4" />
                  <span className="hidden sm:inline">Bu kişiyle komisyon başlat</span>
                  <span className="sm:hidden">Komisyon</span>
                </Link>
              </header>
              <ChatThread
                partnerId={partner.id}
                messages={thread.map((m) => ({
                  id: m.id,
                  content: m.content,
                  time: isToday(m.createdAt, now) ? timeFmt.format(m.createdAt) : fullFmt.format(m.createdAt),
                  isMine: m.senderId === me.id,
                  isRead: m.isRead,
                }))}
              />
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-muted">
              Sohbet etmek için soldan bir kişi seç ya da yeni biriyle konuşmaya başla.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
