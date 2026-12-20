"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, LogOut, MessageCircle, Palette, Trophy, UserRound } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/logo";

type NavUser = { name: string; username: string; avatarUrl: string | null };

export function AppNav({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const profileHref = `/profile/${user.username}`;

  const items = [
    { href: "/", label: "Keşfet", icon: Compass, match: (p: string) => p === "/" },
    { href: "/challenges", label: "Challenge", icon: Trophy, match: (p: string) => p.startsWith("/challenges") },
    { href: "/messages", label: "Mesajlar", icon: MessageCircle, match: (p: string) => p.startsWith("/messages") },
    { href: "/studio", label: "Stüdyo", icon: Palette, match: (p: string) => p.startsWith("/studio") },
    { href: profileHref, label: "Profilim", icon: UserRound, match: (p: string) => p === profileHref },
  ];

  const initial = user.name.trim().charAt(0).toUpperCase();

  return (
    <>
      {/* Masaüstü: sol sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface md:flex">
        <div className="px-6 pb-6 pt-7">
          <Logo className="text-3xl" />
        </div>

        <nav className="flex-1 space-y-1 px-3" aria-label="Ana menü">
          {items.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted hover:bg-background/60 hover:text-foreground"
                }`}
              >
                <Icon className="size-5" />
                {label === "Stüdyo" ? "Stüdyo / Komisyonlar" : label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <Link href={profileHref} className="flex items-center gap-3 rounded-xl p-2 hover:bg-background/60">
            <Avatar user={user} initial={initial} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted">@{user.username}</p>
            </div>
          </Link>
          <form action={logout} className="mt-2">
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-muted transition hover:bg-orange/10 hover:text-orange"
            >
              <LogOut className="size-5" />
              Çıkış Yap
            </button>
          </form>
        </div>
      </aside>

      {/* Mobil: üst bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface/90 px-4 py-3 backdrop-blur md:hidden">
        <Logo className="text-2xl" />
        <form action={logout}>
          <button
            type="submit"
            aria-label="Çıkış Yap"
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-muted hover:text-orange"
          >
            <LogOut className="size-5" />
            <span className="sr-only sm:not-sr-only">Çıkış Yap</span>
          </button>
        </form>
      </header>

      {/* Mobil: alt bar */}
      <nav
        aria-label="Ana menü"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {items.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                active ? "text-primary" : "text-muted"
              }`}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function Avatar({ user, initial }: { user: NavUser; initial: string }) {
  if (user.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatarUrl} alt="" className="size-10 shrink-0 rounded-full border border-border object-cover" />;
  }
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lilac/20 font-semibold text-lilac">
      {initial}
    </span>
  );
}
