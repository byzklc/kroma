import Link from "next/link";
import { CheckCircle2, Columns3, LayoutGrid, Search, TrendingUp, Zap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { STATUSES, STATUS_META, deadlineInfo, formatMoney, isStatus, type CommissionStatusKey } from "@/lib/commission";
import { toDateInput } from "@/lib/dates";
import { CommissionCard, type CommissionView } from "@/components/studio/commission-card";
import { CommissionFormModal } from "@/components/studio/commission-form-modal";

type Params = {
  status?: string;
  q?: string;
  view?: string;
  new?: string;
  client?: string;
  contact?: string;
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<Record<keyof Params, string | string[] | undefined>>;
}) {
  const me = await requireUser();
  const sp = await searchParams;
  const statusParam = first(sp.status);
  const status = isStatus(statusParam) ? statusParam : undefined;
  const q = (first(sp.q) ?? "").trim().slice(0, 80);
  const view = first(sp.view) === "kanban" ? "kanban" : "grid";
  const openNew = first(sp.new) === "1";

  const searchWhere = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { clientName: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [commissions, activeCount, doneCount, expected, totals] = await Promise.all([
    prisma.commission.findMany({
      // Kanban tüm sütunları gösterir; durum sekmesi yalnızca grid görünümünü filtreler.
      where: { ownerId: me.id, ...searchWhere, ...(status && view === "grid" ? { status } : {}) },
      orderBy: [{ deadline: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
    }),
    prisma.commission.count({ where: { ownerId: me.id, status: { not: "TESLIM" } } }),
    prisma.commission.count({ where: { ownerId: me.id, status: "TESLIM" } }),
    prisma.commission.groupBy({
      by: ["currency"],
      where: { ownerId: me.id, status: { not: "TESLIM" } },
      _sum: { price: true },
    }),
    prisma.commission.groupBy({ by: ["status"], where: { ownerId: me.id }, _count: { _all: true } }),
  ]);

  const counts = new Map(totals.map((t) => [t.status, t._count._all]));
  const totalAll = totals.reduce((s, t) => s + t._count._all, 0);
  const expectedLabel =
    expected.length === 0
      ? formatMoney(0, "TRY")
      : expected.map((e) => formatMoney(Number(e._sum.price ?? 0), e.currency)).join(" + ");

  const now = new Date();
  const views: CommissionView[] = commissions.map((c) => {
    const info = deadlineInfo(c.deadline, c.status, now);
    return {
      id: c.id,
      title: c.title,
      clientName: c.clientName,
      clientContact: c.clientContact,
      category: c.category,
      price: Number(c.price),
      currency: c.currency,
      status: c.status,
      deadlineDate: c.deadline ? toDateInput(c.deadline) : "",
      referenceUrl: c.referenceUrl,
      notes: c.notes,
      priceLabel: formatMoney(Number(c.price), c.currency),
      deadlineLabel: info.label,
      deadlineTone: info.tone,
    };
  });

  const href = (over: Partial<Record<"status" | "view", string | undefined>>) => {
    const p = new URLSearchParams();
    const s = "status" in over ? over.status : status;
    const v = "view" in over ? over.view : view;
    if (s) p.set("status", s);
    if (v && v !== "grid") p.set("view", v);
    if (q) p.set("q", q);
    const str = p.toString();
    return str ? `/studio?${str}` : "/studio";
  };

  const tabs: { label: string; value: CommissionStatusKey | undefined; count: number }[] = [
    { label: "Tümü", value: undefined, count: totalAll },
    ...STATUSES.map((s) => ({ label: STATUS_META[s].label, value: s, count: counts.get(s) ?? 0 })),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Stüdyo / Komisyonlar</h1>
          <p className="text-sm text-muted">Sadece senin görebildiğin özel komisyon takip panelin.</p>
        </div>
        <CommissionFormModal
          defaultOpen={openNew}
          defaults={{ clientName: first(sp.client)?.slice(0, 80), clientContact: first(sp.contact)?.slice(0, 120) }}
        />
      </div>

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Özet">
        <Kpi icon={Zap} label="Aktif İşler" value={String(activeCount)} tone="text-sky bg-sky/15" />
        <Kpi icon={TrendingUp} label="Beklenen Gelir" value={expectedLabel} tone="text-primary bg-primary/15" small />
        <Kpi icon={CheckCircle2} label="Tamamlanan İşler" value={String(doneCount)} tone="text-lilac bg-lilac/15" />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Durum filtresi" className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const active = view === "grid" && t.value === status;
              return (
                <Link
                  key={t.label}
                  href={href({ status: t.value, view: "grid" })}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted hover:border-primary/60 hover:text-foreground"
                  }`}
                >
                  {t.label}
                  <span className={`text-xs ${active ? "opacity-80" : "text-muted/80"}`}>{t.count}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 rounded-xl border border-border bg-surface p-1" role="group" aria-label="Görünüm">
            <ViewLink href={href({ view: "grid" })} active={view === "grid"} icon={LayoutGrid} label="Kart" />
            <ViewLink href={href({ view: "kanban", status: undefined })} active={view === "kanban"} icon={Columns3} label="Kanban" />
          </div>
        </div>

        <form action="/studio" className="relative max-w-md">
          {status && view === "grid" && <input type="hidden" name="status" value={status} />}
          {view === "kanban" && <input type="hidden" name="view" value="kanban" />}
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Müşteri veya proje ara…"
            className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </form>
      </section>

      {views.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted">
          {q || status ? "Aramanla eşleşen komisyon yok." : "Henüz komisyon yok. \"Yeni Komisyon\" ile başla."}
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {views.map((c) => (
            <CommissionCard key={c.id} commission={c} />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STATUSES.map((s) => {
            const col = views.filter((c) => c.status === s);
            return (
              <section key={s} className="flex min-h-40 flex-col gap-3 rounded-2xl border border-border bg-background/40 p-3">
                <h2 className="flex items-center gap-2 px-1 text-sm font-semibold">
                  <span className={`size-2.5 rounded-full ${STATUS_META[s].dot}`} />
                  {STATUS_META[s].label}
                  <span className="ml-auto text-xs font-normal text-muted">{col.length}</span>
                </h2>
                {col.length === 0 && <p className="px-1 py-4 text-center text-xs text-muted">Boş</p>}
                {col.map((c) => (
                  <CommissionCard key={c.id} commission={c} />
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  tone,
  small,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone: string;
  small?: boolean;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-5">
      <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="size-6" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className={`truncate font-bold ${small ? "text-xl" : "text-3xl"}`}>{value}</p>
      </div>
    </div>
  );
}

function ViewLink({
  href,
  active,
  icon: Icon,
  label,
}: {
  href: string;
  active: boolean;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
        active ? "bg-primary/15 text-primary" : "text-muted hover:text-foreground"
      }`}
    >
      <Icon className="size-4" />
      {label}
    </Link>
  );
}
