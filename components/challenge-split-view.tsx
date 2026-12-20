"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  Columns2,
  Eye,
  ExternalLink,
  Loader2,
  Maximize2,
  MessageSquare,
  Play,
  SkipForward,
  Trophy,
  Vote,
} from "lucide-react";
import {
  advanceChallengeRound,
  startChallengeVoting,
  voteChallengeMatch,
} from "@/app/actions/challenges";
import { Avatar } from "@/components/avatar";
import { CategoryBadge } from "@/components/artwork-card";

export type ChallengeArtworkItem = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  category: string;
  commentCount: number;
  author: {
    name: string;
    username: string;
    avatarUrl: string | null;
  };
};

export type ChallengeMatchItem = {
  id: string;
  round: number;
  matchIndex: number;
  artworkAId: string;
  artworkBId: string | null;
  winnerArtworkId: string | null;
  votesA: number;
  votesB: number;
  myVoteArtworkId: string | null;
};

const TOURNAMENT_STAGES = ["1. Tur", "Yarı Final", "Final", "Kazanan"] as const;

function getStageIndex(
  tournamentRound: number,
  winnerArtworkId: string | null,
  activeMatchCount: number,
) {
  if (winnerArtworkId) return 3;
  if (tournamentRound <= 0) return -1;
  if (activeMatchCount === 1) return 2;
  if (activeMatchCount === 2) return 1;
  return 0;
}

export function ChallengeSplitView({
  challengeId,
  isOwner,
  tournamentRound,
  winnerArtworkId,
  artworks,
  matches,
}: {
  challengeId: string;
  isOwner: boolean;
  tournamentRound: number;
  winnerArtworkId: string | null;
  artworks: ChallengeArtworkItem[];
  matches: ChallengeMatchItem[];
}) {
  const [layout, setLayout] = useState<"split" | "full">("split");
  const [pending, startTransition] = useTransition();

  const artworkMap = new Map(artworks.map((a) => [a.id, a]));
  const activeMatches = matches.filter((m) => m.round === tournamentRound);

  // Varsayılan seçili çizim: kazanan varsa o, yoksa aktif ilk eşleşmenin A adayı, yoksa ilk katılımcı
  const defaultSelectedId =
    (winnerArtworkId && artworkMap.has(winnerArtworkId) ? winnerArtworkId : null) ??
    activeMatches[0]?.artworkAId ??
    artworks[0]?.id ??
    null;

  const [selectedId, setSelectedId] = useState<string | null>(defaultSelectedId);
  const selected = (selectedId ? artworkMap.get(selectedId) : null) ?? artworks[0] ?? null;
  const winnerArtwork = winnerArtworkId ? artworkMap.get(winnerArtworkId) ?? null : null;

  const stageIndex = getStageIndex(tournamentRound, winnerArtworkId, activeMatches.length);
  const isFinalRound = !winnerArtworkId && tournamentRound > 0 && activeMatches.length === 1;

  if (artworks.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted">
        Henüz çizim gönderilmedi. İlk gönderen sen ol!
      </div>
    );
  }

  return (
    <section className="mt-8 space-y-4">
      {/* Üst araç çubuğu: Katılımcı sayısı + Bölünmüş / Tam Genişlik geçişi */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Katılımcılar &amp; Oylama ({artworks.length})</h2>
        <div
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface p-1"
          role="group"
          aria-label="Görünüm modu"
        >
          <button
            type="button"
            onClick={() => setLayout("split")}
            aria-pressed={layout === "split"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              layout === "split" ? "bg-primary/15 text-primary" : "text-muted hover:text-foreground"
            }`}
          >
            <Columns2 className="size-3.5" />
            Bölünmüş
          </button>
          <button
            type="button"
            onClick={() => setLayout("full")}
            aria-pressed={layout === "full"}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              layout === "full" ? "bg-primary/15 text-primary" : "text-muted hover:text-foreground"
            }`}
          >
            <Maximize2 className="size-3.5" />
            Tam Genişlik
          </button>
        </div>
      </div>

      <div
        className={
          layout === "split"
            ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
            : "grid grid-cols-1 items-start gap-6"
        }
      >
        {/* SOL SÜTUN: Seçili büyük önizleme + küçük thumbnail şeridi */}
        <div className={layout === "split" ? "space-y-4 lg:col-span-7" : "space-y-4"}>
          {selected && (
            <article
              key={selected.id}
              className="overflow-hidden rounded-2xl border border-border bg-surface transition-all"
            >
              <div className="relative flex min-h-[20rem] items-center justify-center bg-background/80 p-2 sm:min-h-[26rem]">
                {winnerArtworkId === selected.id && (
                  <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-primary/50 bg-background/90 px-3 py-1 text-xs font-semibold text-primary backdrop-blur">
                    <Trophy className="size-3.5" />
                    Kazanan Çizim
                  </span>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selected.imageUrl}
                  alt={selected.title}
                  className="max-h-[65vh] w-full rounded-xl object-contain transition duration-300"
                />
              </div>

              <div className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-xl font-bold leading-snug">{selected.title}</h3>
                    <Link
                      href={`/profile/${selected.author.username}`}
                      className="mt-2 inline-flex items-center gap-2 text-sm hover:text-primary"
                    >
                      <Avatar
                        name={selected.author.name}
                        avatarUrl={selected.author.avatarUrl}
                        className="size-7"
                      />
                      <span className="font-medium text-foreground">{selected.author.name}</span>
                      <span className="text-xs text-muted">@{selected.author.username}</span>
                    </Link>
                  </div>
                  <CategoryBadge category={selected.category} />
                </div>

                {selected.description && (
                  <p className="whitespace-pre-wrap text-sm text-foreground/85">{selected.description}</p>
                )}

                <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="size-3.5" />
                    {selected.commentCount} yorum
                  </span>
                  <Link
                    href={`/artwork/${selected.id}`}
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    Eser sayfasını aç
                    <ExternalLink className="size-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          )}

          {/* Katılımcı Thumbnail Şeridi */}
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
              Tüm Katılımcılar ({artworks.length})
            </p>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
              {artworks.map((a) => {
                const isSelected = selected?.id === a.id;
                const isWinner = winnerArtworkId === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    aria-pressed={isSelected}
                    className={`group relative overflow-hidden rounded-xl border text-left transition ${
                      isSelected
                        ? "border-primary ring-2 ring-primary/30"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="aspect-square bg-background">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={a.imageUrl}
                        alt={a.title}
                        loading="lazy"
                        className="size-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    {isWinner && (
                      <span
                        title="Kazanan"
                        className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow"
                      >
                        <Trophy className="size-3" />
                      </span>
                    )}
                    <div className="bg-surface/95 px-2 py-1.5">
                      <p className="truncate text-[11px] font-semibold text-foreground">{a.title}</p>
                      <p className="truncate text-[10px] text-muted">@{a.author.username}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SAĞ SÜTUN: Sabit Anket / Turnuva Oylama Paneli */}
        <aside
          className={
            layout === "split"
              ? "space-y-4 lg:sticky lg:top-6 lg:col-span-5"
              : "space-y-4"
          }
        >
          <div className={`space-y-4 rounded-2xl border border-border bg-surface p-5 ${pending ? "opacity-75" : ""}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Vote className="size-5 text-primary" />
                <h3 className="text-base font-bold">Turnuva &amp; Oylama Paneli</h3>
              </div>
              {tournamentRound > 0 && !winnerArtworkId && (
                <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {TOURNAMENT_STAGES[Math.max(0, stageIndex)]}
                </span>
              )}
            </div>

            {/* Kazanan Rozeti */}
            {winnerArtwork && (
              <button
                type="button"
                onClick={() => setSelectedId(winnerArtwork.id)}
                className="flex w-full items-center gap-3 rounded-xl border border-primary/50 bg-gradient-to-r from-primary/15 via-primary/10 to-lilac/10 p-3 text-left transition hover:border-primary"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={winnerArtwork.imageUrl}
                  alt={winnerArtwork.title}
                  className="size-14 shrink-0 rounded-lg border border-primary/40 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                    <Trophy className="size-3.5" />
                    🏆 Kazanan Çizim
                  </span>
                  <p className="truncate text-sm font-semibold text-foreground">{winnerArtwork.title}</p>
                  <p className="truncate text-xs text-muted">@{winnerArtwork.author.username}</p>
                </div>
              </button>
            )}

            {/* Tur İlerleme Göstergesi: 1. Tur → Yarı Final → Final → Kazanan */}
            <ol className="grid grid-cols-4 gap-1.5" aria-label="Turnuva aşamaları">
              {TOURNAMENT_STAGES.map((label, idx) => {
                const active = idx === stageIndex;
                const done = stageIndex > idx;
                return (
                  <li
                    key={label}
                    className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-medium transition ${
                      active
                        ? "border-primary bg-primary/15 text-primary"
                        : done
                          ? "border-primary/30 bg-background/60 text-primary/80"
                          : "border-border bg-background/30 text-muted"
                    }`}
                  >
                    {label}
                  </li>
                );
              })}
            </ol>

            {/* Oylama henüz başlamadıysa */}
            {tournamentRound === 0 && !winnerArtworkId && (
              <div className="space-y-3 rounded-xl border border-dashed border-border bg-background/40 p-4 text-center">
                <p className="text-sm text-muted">
                  Oylama henüz başlamadı. Soldan katılımcı çizimlerini inceleyebilirsin.
                </p>
                {isOwner && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={pending || artworks.length < 2}
                      onClick={() => startTransition(() => startChallengeVoting(challengeId))}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {pending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
                      Oylamayı Başlat
                    </button>
                    {artworks.length < 2 && (
                      <p className="text-[11px] text-muted">
                        Oylamayı başlatmak için en az 2 katılımcı çizimi gerekli.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Aktif Eşleşmeler */}
            {tournamentRound > 0 && !winnerArtworkId && activeMatches.length > 0 && (
              <div className="space-y-3">
                {activeMatches.map((match, idx) => {
                  const artA = artworkMap.get(match.artworkAId);
                  const artB = match.artworkBId ? artworkMap.get(match.artworkBId) : null;
                  if (!artA) return null;

                  // Tek sayılı turda bay geçen çizim
                  if (!artB) {
                    return (
                      <div
                        key={match.id}
                        className="rounded-xl border border-border bg-background/40 p-3 text-xs text-muted"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(artA.id)}
                          className="flex w-full items-center gap-2.5 text-left hover:text-primary"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={artA.imageUrl} alt={artA.title} className="size-10 rounded-lg object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-foreground">{artA.title}</p>
                            <p className="text-[11px] text-primary">Bu turu bay geçerek sonraki tura yükseldi</p>
                          </div>
                        </button>
                      </div>
                    );
                  }

                  const totalVotes = match.votesA + match.votesB;
                  const pctA = totalVotes ? Math.round((match.votesA / totalVotes) * 100) : 0;
                  const pctB = totalVotes ? Math.round((match.votesB / totalVotes) * 100) : 0;

                  const candidates = [
                    { key: "A" as const, art: artA, votes: match.votesA, pct: pctA },
                    { key: "B" as const, art: artB, votes: match.votesB, pct: pctB },
                  ];

                  return (
                    <div key={match.id} className="space-y-2.5 rounded-xl border border-border bg-background/40 p-3.5">
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span className="font-semibold text-foreground/90">
                          {activeMatches.length === 1 ? "Final Eşleşmesi" : `Eşleşme #${idx + 1}`}
                        </span>
                        <span>{totalVotes} oy</span>
                      </div>

                      {/* A'yı İncele / B'yi İncele hızlı kısayolları */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {candidates.map(({ key, art }) => {
                          const inspecting = selected?.id === art.id;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setSelectedId(art.id)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                                inspecting
                                  ? "border-primary bg-primary/15 text-primary"
                                  : "border-border bg-surface text-muted hover:border-primary/50 hover:text-foreground"
                              }`}
                            >
                              <Eye className="size-3" />
                              {key}&apos;yı İncele
                            </button>
                          );
                        })}
                      </div>

                      {/* Aday Kartları + Oy Ver */}
                      <div className="space-y-2">
                        {candidates.map(({ key, art, votes, pct }) => {
                          const voted = match.myVoteArtworkId === art.id;
                          const inspecting = selected?.id === art.id;

                          return (
                            <div
                              key={art.id}
                              className={`relative overflow-hidden rounded-xl border p-2.5 transition ${
                                voted
                                  ? "border-primary bg-primary/10"
                                  : inspecting
                                    ? "border-primary/60 bg-surface"
                                    : "border-border bg-surface/80 hover:border-primary/40"
                              }`}
                            >
                              {/* Yüzde dolum barı */}
                              <div
                                aria-hidden
                                className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-300 ${
                                  voted ? "bg-primary/20" : "bg-lilac/10"
                                }`}
                                style={{ width: `${pct}%` }}
                              />

                              <div className="relative flex items-center gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedId(art.id)}
                                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={art.imageUrl}
                                    alt={art.title}
                                    className={`size-11 shrink-0 rounded-lg border object-cover ${
                                      inspecting ? "border-primary" : "border-border"
                                    }`}
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-foreground">
                                      <span className="mr-1 text-muted">{key}.</span>
                                      {art.title}
                                    </p>
                                    <p className="truncate text-[11px] text-muted">
                                      @{art.author.username} · %{pct} ({votes})
                                    </p>
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  disabled={pending}
                                  onClick={() => {
                                    setSelectedId(art.id);
                                    startTransition(() => voteChallengeMatch(match.id, art.id));
                                  }}
                                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                                    voted
                                      ? "bg-primary text-primary-foreground"
                                      : "border border-border bg-background/80 text-foreground hover:border-primary hover:text-primary"
                                  }`}
                                >
                                  {voted && <Check className="size-3.5" />}
                                  {voted ? "Oylandı" : "Oy Ver"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Sahip Kontrolleri: Turu Bitir & Sonraki Tura Geç */}
            {isOwner && tournamentRound > 0 && !winnerArtworkId && (
              <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => advanceChallengeRound(challengeId))}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <SkipForward className="size-4" />}
                {isFinalRound ? "Finali Bitir & Kazananı İlan Et" : "Turu Bitir & Sonraki Tura Geç"}
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
