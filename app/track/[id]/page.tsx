import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, Sparkles, Tag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { STATUS_META, deadlineInfo } from "@/lib/commission";
import { Avatar } from "@/components/avatar";
import { Logo } from "@/components/logo";
import { DeadlineBar } from "@/components/studio/deadline-bar";
import { ProgressPanel } from "@/components/studio/progress-panel";
import { RevisionBadge } from "@/components/studio/revision-badge";

export const metadata: Metadata = {
  title: "Sipariş Takibi · Kroma",
  description: "Komisyon durumunu canlı olarak takip et.",
};

async function TrackContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Gizlilik için price, extraRevisionTotal, paidRevisionPrice, clientContact ve notes sorguya dahil edilmez.
  const commission = await prisma.commission.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      category: true,
      status: true,
      progress: true,
      useChecklist: true,
      maxRevisions: true,
      usedRevisions: true,
      deadline: true,
      referenceUrl: true,
      updatedAt: true,
      owner: { select: { name: true, username: true, avatarUrl: true } },
      steps: {
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: {
          id: true,
          title: true,
          weight: true,
          isDone: true,
          isRevision: true,
          revisionNo: true,
          order: true,
        },
      },
    },
  });

  if (!commission) notFound();

  const statusMeta = STATUS_META[commission.status];
  const deadline = deadlineInfo(commission.deadline, commission.status, new Date());
  const isUrgent = deadline.tone === "urgent";
  const updatedLabel = commission.updatedAt.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="relative w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <Logo className="text-2xl" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted">
          <Sparkles className="size-3.5 text-primary" />
          Canlı Sipariş Takibi
        </span>
      </div>

      <article
        className={`space-y-6 rounded-2xl border bg-surface p-6 shadow-2xl shadow-black/30 sm:p-8 ${
          isUrgent ? "border-rose-400/35" : "border-border"
        }`}
      >
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-muted">
              <Tag className="size-3.5" />
              {commission.category}
            </span>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badge}`}>
              {statusMeta.label}
            </span>
          </div>

          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{commission.title}</h1>

          <div className="flex items-center gap-3 pt-1">
            <Avatar name={commission.owner.name} avatarUrl={commission.owner.avatarUrl} className="size-10" />
            <div className="min-w-0">
              <p className="text-xs text-muted">Çizer</p>
              <p className="truncate text-sm font-semibold">
                {commission.owner.name}{" "}
                <span className="font-normal text-muted">@{commission.owner.username}</span>
              </p>
            </div>
          </div>
        </header>

        <section className="space-y-3">
          <ProgressPanel
            editable={false}
            commissionId={commission.id}
            progress={commission.progress}
            useChecklist={commission.useChecklist}
            steps={commission.steps}
          />
          <div>
            <RevisionBadge maxRevisions={commission.maxRevisions} usedRevisions={commission.usedRevisions} />
          </div>
        </section>

        <section className="rounded-xl border border-border bg-background/40 p-4 sm:p-5">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Teslim Tarihi</h2>
          <DeadlineBar deadline={deadline} />
        </section>

        {commission.referenceUrl && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-4 py-3">
            <span className="text-sm text-muted">Referans bağlantısı</span>
            <a
              href={commission.referenceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary/15 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
            >
              <ExternalLink className="size-3.5" />
              Referansı Aç
            </a>
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted">
          <span>Son güncelleme: {updatedLabel}</span>
          <Link href="/login" className="text-primary hover:underline">
            Kroma&apos;ya giriş yap
          </Link>
        </footer>
      </article>
    </div>
  );
}

export default function TrackPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <Suspense fallback={<div className="h-96 w-full max-w-2xl animate-pulse rounded-2xl border border-border bg-surface" />}>
        <TrackContent params={params} />
      </Suspense>
    </main>
  );
}
