"use client";

import { useState, useTransition } from "react";
import { Check, GripVertical, ListChecks, Plus, RotateCcw, SlidersHorizontal, Trash2 } from "lucide-react";
import {
  addCommissionStep,
  deleteCommissionStep,
  openRevisionRound,
  reorderCommissionSteps,
  toggleChecklistMode,
  toggleCommissionStep,
  updateCommissionProgress,
} from "@/app/actions/commissions";

export type StepView = {
  id: string;
  title: string;
  weight: number;
  isDone: boolean;
  isRevision: boolean;
  revisionNo: number | null;
  order: number;
};

function groupRevisions(steps: StepView[]) {
  const map = new Map<number, StepView[]>();
  for (const s of steps) {
    if (!s.isRevision) continue;
    const no = s.revisionNo ?? 1;
    const list = map.get(no) ?? [];
    list.push(s);
    map.set(no, list);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

export function ProgressPanel({
  commissionId,
  progress,
  useChecklist,
  steps,
  editable = false,
}: {
  commissionId: string;
  progress: number;
  useChecklist: boolean;
  steps: StepView[];
  editable?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [sliderValue, setSliderValue] = useState(progress);
  const [prevPropProgress, setPrevPropProgress] = useState(progress);
  if (progress !== prevPropProgress) {
    setPrevPropProgress(progress);
    setSliderValue(progress);
  }

  const mainSteps = steps.filter((s) => !s.isRevision);
  const revisionGroups = groupRevisions(steps);
  const nextRevisionNo = (revisionGroups.at(-1)?.[0] ?? 0) + 1;

  const [dragId, setDragId] = useState<string | null>(null);
  const [newMainTitle, setNewMainTitle] = useState("");
  const [newMainWeight, setNewMainWeight] = useState("25");
  const [revInputByNo, setRevInputByNo] = useState<Record<number, string>>({});

  function handleSliderCommit(val: number) {
    startTransition(() => updateCommissionProgress(commissionId, val));
  }

  function handleDrop(targetId: string, list: StepView[]) {
    if (!dragId || dragId === targetId) return;
    const ids = list.map((s) => s.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) return;
    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setDragId(null);
    startTransition(() => reorderCommissionSteps(commissionId, next));
  }

  function handleAddMainStep(e: React.FormEvent) {
    e.preventDefault();
    const title = newMainTitle.trim();
    if (title.length < 2) return;
    const weight = Math.min(100, Math.max(1, Number(newMainWeight) || 25));
    setNewMainTitle("");
    startTransition(async () => {
      await addCommissionStep(commissionId, { title, weight, isRevision: false });
    });
  }

  function handleAddRevStep(e: React.FormEvent, revisionNo: number) {
    e.preventDefault();
    const title = (revInputByNo[revisionNo] ?? "").trim();
    if (title.length < 2) return;
    setRevInputByNo((prev) => ({ ...prev, [revisionNo]: "" }));
    startTransition(async () => {
      await addCommissionStep(commissionId, { title, weight: 100, isRevision: true, revisionNo });
    });
  }

  return (
    <div className={`space-y-3 ${pending ? "opacity-75" : ""}`}>
      {/* Ana İlerleme Barı */}
      <div className="space-y-2 rounded-xl border border-border/80 bg-background/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground/90">Ana İlerleme</span>
          <div className="flex items-center gap-2">
            {editable && (
              <button
                type="button"
                disabled={pending}
                onClick={() => startTransition(() => toggleChecklistMode(commissionId, !useChecklist))}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium transition ${
                  useChecklist
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border text-muted hover:text-foreground"
                }`}
                title={useChecklist ? "Madde listesi + slider senkronize" : "Sadece manuel slider"}
              >
                {useChecklist ? <ListChecks className="size-3" /> : <SlidersHorizontal className="size-3" />}
                {useChecklist ? "Checklist" : "Manuel"}
              </button>
            )}
            <span className="text-xs font-bold text-primary">%{sliderValue}</span>
          </div>
        </div>

        {/* Görsel bar */}
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-border"
          role="progressbar"
          aria-valuenow={sliderValue}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-primary transition-all duration-200"
            style={{ width: `${sliderValue}%` }}
          />
        </div>

        {/* Çizer için interaktif slider */}
        {editable && (
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={sliderValue}
            aria-label="Ana ilerleme yüzdesi"
            onChange={(e) => setSliderValue(Number(e.target.value))}
            onMouseUp={(e) => handleSliderCommit(Number(e.currentTarget.value))}
            onTouchEnd={(e) => handleSliderCommit(Number(e.currentTarget.value))}
            onKeyUp={(e) => handleSliderCommit(Number(e.currentTarget.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-border accent-primary"
          />
        )}

        {/* Ana madde listesi */}
        {useChecklist && (mainSteps.length > 0 || editable) && (
          <div className="space-y-1.5 pt-1">
            {mainSteps.map((step) => (
              <div
                key={step.id}
                draggable={editable}
                onDragStart={() => editable && setDragId(step.id)}
                onDragOver={(e) => editable && e.preventDefault()}
                onDrop={() => editable && handleDrop(step.id, mainSteps)}
                className={`flex items-center gap-2 rounded-lg border border-border/60 bg-surface/60 px-2 py-1.5 text-xs ${
                  dragId === step.id ? "opacity-40" : ""
                }`}
              >
                {editable && <GripVertical className="size-3.5 shrink-0 cursor-grab text-muted/70" />}
                {editable ? (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => startTransition(() => toggleCommissionStep(step.id))}
                    className={`flex size-4 shrink-0 items-center justify-center rounded border transition ${
                      step.isDone
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background hover:border-primary"
                    }`}
                    aria-label={step.isDone ? "Tamamlandı işaretini kaldır" : "Tamamlandı işaretle"}
                  >
                    {step.isDone && <Check className="size-3" />}
                  </button>
                ) : (
                  <span
                    className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                      step.isDone
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background"
                    }`}
                  >
                    {step.isDone && <Check className="size-3" />}
                  </span>
                )}
                <span className={`min-w-0 flex-1 truncate ${step.isDone ? "text-muted line-through" : "text-foreground"}`}>
                  {step.title}
                </span>
                <span className="shrink-0 text-[10px] font-medium text-muted">%{step.weight}</span>
                {editable && (
                  <button
                    type="button"
                    disabled={pending}
                    aria-label="Maddeyi sil"
                    onClick={() => startTransition(() => deleteCommissionStep(step.id))}
                    className="rounded p-0.5 text-muted hover:text-orange"
                  >
                    <Trash2 className="size-3" />
                  </button>
                )}
              </div>
            ))}

            {editable && (
              <form onSubmit={handleAddMainStep} className="flex gap-1.5 pt-1">
                <input
                  value={newMainTitle}
                  onChange={(e) => setNewMainTitle(e.target.value)}
                  placeholder="Yeni madde (ör. Gölgelendirme)…"
                  maxLength={120}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs outline-none focus:border-primary"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={newMainWeight}
                  onChange={(e) => setNewMainWeight(e.target.value)}
                  title="Ağırlık (%)"
                  className="w-14 rounded-lg border border-border bg-background px-2 py-1 text-center text-xs outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={pending || newMainTitle.trim().length < 2}
                  aria-label="Madde ekle"
                  className="inline-flex items-center justify-center rounded-lg bg-primary/15 px-2 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-40"
                >
                  <Plus className="size-3.5" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Ayrı Revize Barları (Revize #1, #2, ...) */}
      {revisionGroups.map(([revNo, revSteps]) => {
        const doneCount = revSteps.filter((s) => s.isDone).length;
        const pct = revSteps.length > 0 ? Math.round((doneCount / revSteps.length) * 100) : 0;
        const doneAll = pct === 100;
        return (
          <div key={revNo} className="space-y-2 rounded-xl border border-orange/30 bg-orange/5 p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-orange">
                <RotateCcw className="size-3.5" />
                Revize #{revNo}
              </span>
              <span className={`font-bold ${doneAll ? "text-emerald-400" : "text-orange"}`}>%{pct}</span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-orange/20">
              <div
                className={`h-full rounded-full transition-all duration-200 ${doneAll ? "bg-emerald-400" : "bg-orange"}`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="space-y-1">
              {revSteps.map((step) => (
                <div
                  key={step.id}
                  draggable={editable}
                  onDragStart={() => editable && setDragId(step.id)}
                  onDragOver={(e) => editable && e.preventDefault()}
                  onDrop={() => editable && handleDrop(step.id, revSteps)}
                  className="flex items-center gap-2 rounded-lg border border-border/50 bg-surface/60 px-2 py-1 text-xs"
                >
                  {editable && <GripVertical className="size-3 shrink-0 cursor-grab text-muted/70" />}
                  {editable ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => startTransition(() => toggleCommissionStep(step.id))}
                      className={`flex size-4 shrink-0 items-center justify-center rounded border transition ${
                        step.isDone
                          ? "border-emerald-400 bg-emerald-400 text-primary-foreground"
                          : "border-orange/50 bg-background hover:border-orange"
                      }`}
                    >
                      {step.isDone && <Check className="size-3" />}
                    </button>
                  ) : (
                    <span
                      className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                        step.isDone
                          ? "border-emerald-400 bg-emerald-400 text-primary-foreground"
                          : "border-orange/50 bg-background"
                      }`}
                    >
                      {step.isDone && <Check className="size-3" />}
                    </span>
                  )}
                  <span className={`min-w-0 flex-1 break-words ${step.isDone ? "text-muted line-through" : "text-foreground"}`}>
                    {step.title}
                  </span>
                  {editable && (
                    <button
                      type="button"
                      disabled={pending}
                      aria-label="Revize maddesini sil"
                      onClick={() => startTransition(() => deleteCommissionStep(step.id))}
                      className="rounded p-0.5 text-muted hover:text-orange"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {editable && (
              <form onSubmit={(e) => handleAddRevStep(e, revNo)} className="flex gap-1.5 pt-0.5">
                <input
                  value={revInputByNo[revNo] ?? ""}
                  onChange={(e) => setRevInputByNo((prev) => ({ ...prev, [revNo]: e.target.value }))}
                  placeholder={`Revize #${revNo} maddesi ekle…`}
                  maxLength={120}
                  className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs outline-none focus:border-orange"
                />
                <button
                  type="submit"
                  disabled={pending || (revInputByNo[revNo] ?? "").trim().length < 2}
                  aria-label="Revize maddesi ekle"
                  className="inline-flex items-center justify-center rounded-lg bg-orange/15 px-2 py-1 text-xs font-semibold text-orange hover:bg-orange hover:text-primary-foreground disabled:opacity-40"
                >
                  <Plus className="size-3.5" />
                </button>
              </form>
            )}
          </div>
        );
      })}

      {/* Çizer: Yeni Revize Turu Aç (#X) */}
      {editable && (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => openRevisionRound(commissionId))}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-orange/40 px-3 py-1.5 text-xs font-medium text-orange transition hover:border-orange hover:bg-orange/10 disabled:opacity-50"
        >
          <RotateCcw className="size-3.5" />
          Yeni Revize Turu Aç (#{nextRevisionNo})
        </button>
      )}
    </div>
  );
}
