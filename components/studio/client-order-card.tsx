import Link from "next/link";
import { ExternalLink, MessageCircle, Tag } from "lucide-react";
import { STATUS_META, type CommissionStatusKey, type DeadlineMeta } from "@/lib/commission";
import { Avatar } from "@/components/avatar";
import { DeadlineBar } from "@/components/studio/deadline-bar";
import { ProgressPanel, type StepView } from "@/components/studio/progress-panel";
import { RevisionBadge } from "@/components/studio/revision-badge";
import { ClientRevisionRequestBox } from "@/components/studio/revision-requests-box";

export type ClientOrderView = {
  id: string;
  title: string;
  category: string;
  status: CommissionStatusKey;
  progress: number;
  useChecklist: boolean;
  maxRevisions: number;
  usedRevisions: number;
  allowPaidRevisions: boolean;
  paidRevisionPrice: number | null;
  currency: string;
  pendingRequestCount: number;
  deadline: DeadlineMeta;
  steps: StepView[];
  owner: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
  };
};

export function ClientOrderCard({ order }: { order: ClientOrderView }) {
  const meta = STATUS_META[order.status];
  const isUrgent = order.deadline.tone === "urgent";

  return (
    <article
      className={`flex flex-col gap-3.5 rounded-2xl border bg-surface p-4 transition ${
        isUrgent ? "border-rose-400/35" : "border-border"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold leading-snug">{order.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <Tag className="size-3.5" />
            {order.category}
          </p>
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.badge}`}>
          {meta.label}
        </span>
      </div>

      <Link
        href={`/profile/${order.owner.username}`}
        className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/40 px-3 py-2 transition hover:border-primary/40"
      >
        <Avatar name={order.owner.name} avatarUrl={order.owner.avatarUrl} className="size-8" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{order.owner.name}</p>
          <p className="truncate text-xs text-muted">@{order.owner.username}</p>
        </div>
      </Link>

      {/* Ana bar + maddeler + ayrı Revize #1/#2 barları (salt okunur) */}
      <ProgressPanel
        editable={false}
        commissionId={order.id}
        progress={order.progress}
        useChecklist={order.useChecklist}
        steps={order.steps}
      />

      <div className="mt-auto space-y-2.5">
        <RevisionBadge maxRevisions={order.maxRevisions} usedRevisions={order.usedRevisions} />
        <ClientRevisionRequestBox
          commissionId={order.id}
          maxRevisions={order.maxRevisions}
          usedRevisions={order.usedRevisions}
          allowPaidRevisions={order.allowPaidRevisions}
          paidRevisionPrice={order.paidRevisionPrice}
          currency={order.currency}
          pendingCount={order.pendingRequestCount}
        />
        <DeadlineBar deadline={order.deadline} />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Link
          href={`/messages?user=${order.owner.id}`}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary/15 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
        >
          <MessageCircle className="size-3.5" />
          Çizere Mesaj At
        </Link>
        <Link
          href={`/track/${order.id}`}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
        >
          <ExternalLink className="size-3.5" />
          Takip Sayfasını Aç
        </Link>
      </div>
    </article>
  );
}
