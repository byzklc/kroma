"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { commissionSchema, revisionRequestSchema, stepSchema } from "@/lib/validations/commission";
import { isStatus } from "@/lib/commission";
import type { FormState } from "@/app/actions/artworks";

function toData(d: ReturnType<typeof commissionSchema.parse>, clientId: string | null) {
  return {
    title: d.title,
    clientName: d.clientName,
    clientContact: d.clientContact ?? null,
    clientId,
    category: d.category,
    price: d.price,
    currency: d.currency,
    status: d.status,
    maxRevisions: d.maxRevisions,
    usedRevisions: d.usedRevisions,
    allowPaidRevisions: d.allowPaidRevisions,
    paidRevisionPrice: d.allowPaidRevisions ? (d.paidRevisionPrice ?? null) : null,
    deadline: d.deadline ?? null,
    referenceUrl: d.referenceUrl ?? null,
    notes: d.notes ?? null,
  };
}

function revalidateCommission(commissionId: string) {
  revalidatePath("/studio");
  revalidatePath(`/track/${commissionId}`);
}

async function recalculateMainProgress(commissionId: string) {
  const mainSteps = await prisma.commissionStep.findMany({
    where: { commissionId, isRevision: false },
    select: { weight: true, isDone: true },
  });
  if (mainSteps.length === 0) return;
  const totalWeight = mainSteps.reduce((s, st) => s + Math.max(1, st.weight), 0);
  const doneWeight = mainSteps.reduce((s, st) => s + (st.isDone ? Math.max(1, st.weight) : 0), 0);
  const progress = Math.min(100, Math.max(0, Math.round((doneWeight / totalWeight) * 100)));
  await prisma.commission.update({ where: { id: commissionId }, data: { progress } });
}

async function resolveClientId(
  clientUsername: string | undefined,
  ownerId: string,
): Promise<{ clientId: string | null } | { error: FormState }> {
  if (!clientUsername) return { clientId: null };
  const client = await prisma.user.findUnique({
    where: { username: clientUsername },
    select: { id: true },
  });
  if (!client) {
    return { error: { fieldErrors: { clientUsername: [`"@${clientUsername}" kullanıcı adına sahip Kroma üyesi bulunamadı`] } } };
  }
  if (client.id === ownerId) {
    return { error: { fieldErrors: { clientUsername: ["Kendini müşteri olarak bağlayamazsın"] } } };
  }
  return { clientId: client.id };
}

export async function createCommission(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = commissionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const resolved = await resolveClientId(parsed.data.clientUsername, user.id);
  if ("error" in resolved) return resolved.error;

  await prisma.commission.create({ data: { ...toData(parsed.data, resolved.clientId), ownerId: user.id } });
  revalidatePath("/studio");
  return { ok: true };
}

export async function updateCommission(
  commissionId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = commissionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const resolved = await resolveClientId(parsed.data.clientUsername, user.id);
  if ("error" in resolved) return resolved.error;

  const { count } = await prisma.commission.updateMany({
    where: { id: commissionId, ownerId: user.id },
    data: toData(parsed.data, resolved.clientId),
  });
  if (count === 0) return { error: "Bu komisyonu düzenleme yetkin yok." };

  revalidateCommission(commissionId);
  return { ok: true };
}

export async function updateCommissionStatus(commissionId: string, status: string) {
  const user = await requireUser();
  if (!isStatus(status)) return;
  await prisma.commission.updateMany({ where: { id: commissionId, ownerId: user.id }, data: { status } });
  revalidateCommission(commissionId);
}

/** Manuel slider güncellemesi; checklist açıksa ana maddeleri sırayla senkronize eder. */
export async function updateCommissionProgress(commissionId: string, rawProgress: number) {
  const user = await requireUser();
  const progress = Math.min(100, Math.max(0, Math.round(rawProgress)));
  const commission = await prisma.commission.findFirst({
    where: { id: commissionId, ownerId: user.id },
    select: { id: true, useChecklist: true },
  });
  if (!commission) return;

  await prisma.$transaction(async (tx) => {
    await tx.commission.update({ where: { id: commissionId }, data: { progress } });

    if (commission.useChecklist) {
      const steps = await tx.commissionStep.findMany({
        where: { commissionId, isRevision: false },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
        select: { id: true, weight: true },
      });
      const totalWeight = steps.reduce((s, st) => s + Math.max(1, st.weight), 0);
      if (totalWeight > 0) {
        let acc = 0;
        for (const st of steps) {
          acc += Math.max(1, st.weight);
          const threshold = Math.round((acc / totalWeight) * 100);
          const shouldBeDone = progress >= threshold && progress > 0;
          await tx.commissionStep.update({ where: { id: st.id }, data: { isDone: shouldBeDone } });
        }
      }
    }
  });

  revalidateCommission(commissionId);
}

export async function toggleChecklistMode(commissionId: string, useChecklist: boolean) {
  const user = await requireUser();
  const commission = await prisma.commission.findFirst({
    where: { id: commissionId, ownerId: user.id },
    select: { id: true },
  });
  if (!commission) return;

  await prisma.commission.update({ where: { id: commissionId }, data: { useChecklist } });
  if (useChecklist) {
    const count = await prisma.commissionStep.count({ where: { commissionId, isRevision: false } });
    if (count > 0) await recalculateMainProgress(commissionId);
  }
  revalidateCommission(commissionId);
}

export async function addCommissionStep(
  commissionId: string,
  input: { title: string; weight?: number; isRevision?: boolean; revisionNo?: number | null },
): Promise<FormState> {
  const user = await requireUser();
  const commission = await prisma.commission.findFirst({
    where: { id: commissionId, ownerId: user.id },
    select: { id: true, useChecklist: true },
  });
  if (!commission) return { error: "Yetkisiz işlem." };

  const parsed = stepSchema.safeParse({ title: input.title, weight: input.weight ?? 25 });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const isRevision = !!input.isRevision;
  const last = await prisma.commissionStep.findFirst({
    where: { commissionId, isRevision, revisionNo: isRevision ? (input.revisionNo ?? 1) : null },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  await prisma.commissionStep.create({
    data: {
      commissionId,
      title: parsed.data.title,
      weight: parsed.data.weight,
      isRevision,
      revisionNo: isRevision ? (input.revisionNo ?? 1) : null,
      order: (last?.order ?? -1) + 1,
    },
  });

  if (!isRevision) {
    if (!commission.useChecklist) {
      await prisma.commission.update({ where: { id: commissionId }, data: { useChecklist: true } });
    }
    await recalculateMainProgress(commissionId);
  }

  revalidateCommission(commissionId);
  return { ok: true };
}

export async function toggleCommissionStep(stepId: string) {
  const user = await requireUser();
  const step = await prisma.commissionStep.findUnique({
    where: { id: stepId },
    select: { id: true, isDone: true, isRevision: true, commissionId: true, commission: { select: { ownerId: true, useChecklist: true } } },
  });
  if (!step || step.commission.ownerId !== user.id) return;

  await prisma.commissionStep.update({ where: { id: stepId }, data: { isDone: !step.isDone } });
  if (!step.isRevision && step.commission.useChecklist) {
    await recalculateMainProgress(step.commissionId);
  }
  revalidateCommission(step.commissionId);
}

export async function deleteCommissionStep(stepId: string) {
  const user = await requireUser();
  const step = await prisma.commissionStep.findUnique({
    where: { id: stepId },
    select: { id: true, isRevision: true, commissionId: true, commission: { select: { ownerId: true, useChecklist: true } } },
  });
  if (!step || step.commission.ownerId !== user.id) return;

  await prisma.commissionStep.delete({ where: { id: stepId } });
  if (!step.isRevision && step.commission.useChecklist) {
    await recalculateMainProgress(step.commissionId);
  }
  revalidateCommission(step.commissionId);
}

export async function reorderCommissionSteps(commissionId: string, orderedIds: string[]) {
  const user = await requireUser();
  const commission = await prisma.commission.findFirst({
    where: { id: commissionId, ownerId: user.id },
    select: { id: true },
  });
  if (!commission || orderedIds.length === 0) return;

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.commissionStep.updateMany({
        where: { id, commissionId },
        data: { order: index },
      }),
    ),
  );
  revalidateCommission(commissionId);
}

/** Çizerin sonradan +1 ücretsiz revize hakkı eklemesi. */
export async function addRevisionAllowance(commissionId: string) {
  const user = await requireUser();
  await prisma.commission.updateMany({
    where: { id: commissionId, ownerId: user.id },
    data: { maxRevisions: { increment: 1 } },
  });
  revalidateCommission(commissionId);
}

/** Çizerin manuel yeni revize turu (#X) açması. */
export async function openRevisionRound(commissionId: string, firstStepTitle?: string) {
  const user = await requireUser();
  const commission = await prisma.commission.findFirst({
    where: { id: commissionId, ownerId: user.id },
    select: { id: true },
  });
  if (!commission) return;

  const maxRev = await prisma.commissionStep.aggregate({
    where: { commissionId, isRevision: true },
    _max: { revisionNo: true },
  });
  const nextNo = (maxRev._max.revisionNo ?? 0) + 1;
  const title = (firstStepTitle ?? "").trim().slice(0, 120) || `Revize #${nextNo} düzenlemesi`;

  await prisma.$transaction([
    prisma.commissionStep.create({
      data: {
        commissionId,
        title,
        weight: 100,
        isDone: false,
        isRevision: true,
        revisionNo: nextNo,
        order: 0,
      },
    }),
    prisma.commission.update({
      where: { id: commissionId },
      data: { usedRevisions: { increment: 1 }, status: "REVIZE" },
    }),
  ]);
  revalidateCommission(commissionId);
}

/** Müşterinin revize talebi göndermesi (ücretsiz hak varsa ücretsiz, yoksa ücretli). */
export async function createRevisionRequest(
  commissionId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = revisionRequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const commission = await prisma.commission.findFirst({
    where: { id: commissionId, clientId: user.id },
    select: {
      id: true,
      maxRevisions: true,
      usedRevisions: true,
      allowPaidRevisions: true,
      paidRevisionPrice: true,
    },
  });
  if (!commission) return { error: "Bu siparişe revize talebi gönderme yetkin yok." };

  const remaining = Math.max(0, commission.maxRevisions - commission.usedRevisions);
  const isPaid = remaining === 0;

  if (isPaid && !commission.allowPaidRevisions) {
    return { error: "Ücretsiz revize hakkı doldu ve ek ücretli revize kapalı." };
  }

  await prisma.revisionRequest.create({
    data: {
      commissionId: commission.id,
      note: parsed.data.note,
      isPaid,
      extraPrice: isPaid ? (commission.paidRevisionPrice ?? 0) : null,
      status: "PENDING",
    },
  });

  revalidateCommission(commission.id);
  return { ok: true };
}

/** Çizerin gelen PENDING revize talebini onaylaması (yeni revize turu + ücretli ise fiyat güncellemesi). */
export async function approveRevisionRequest(requestId: string, customExtraPrice?: number) {
  const user = await requireUser();
  const req = await prisma.revisionRequest.findUnique({
    where: { id: requestId },
    include: {
      commission: { select: { id: true, ownerId: true, paidRevisionPrice: true } },
    },
  });
  if (!req || req.commission.ownerId !== user.id || req.status !== "PENDING") return;

  const finalExtraPrice = req.isPaid
    ? Math.max(0, Number.isFinite(customExtraPrice) ? (customExtraPrice as number) : Number(req.extraPrice ?? req.commission.paidRevisionPrice ?? 0))
    : 0;

  const maxRev = await prisma.commissionStep.aggregate({
    where: { commissionId: req.commissionId, isRevision: true },
    _max: { revisionNo: true },
  });
  const nextNo = (maxRev._max.revisionNo ?? 0) + 1;

  await prisma.$transaction([
    prisma.revisionRequest.update({
      where: { id: req.id },
      data: {
        status: "APPROVED",
        extraPrice: req.isPaid ? finalExtraPrice : null,
      },
    }),
    prisma.commissionStep.create({
      data: {
        commissionId: req.commissionId,
        title: req.note.slice(0, 120),
        weight: 100,
        isDone: false,
        isRevision: true,
        revisionNo: nextNo,
        order: 0,
      },
    }),
    prisma.commission.update({
      where: { id: req.commissionId },
      data: {
        status: "REVIZE",
        usedRevisions: { increment: 1 },
        ...(req.isPaid && finalExtraPrice > 0 ? { extraRevisionTotal: { increment: finalExtraPrice } } : {}),
      },
    }),
  ]);

  revalidateCommission(req.commissionId);
}

/** Çizerin gelen PENDING revize talebini reddetmesi. */
export async function rejectRevisionRequest(requestId: string) {
  const user = await requireUser();
  const req = await prisma.revisionRequest.findUnique({
    where: { id: requestId },
    select: { id: true, commissionId: true, status: true, commission: { select: { ownerId: true } } },
  });
  if (!req || req.commission.ownerId !== user.id || req.status !== "PENDING") return;

  await prisma.revisionRequest.update({ where: { id: req.id }, data: { status: "REJECTED" } });
  revalidateCommission(req.commissionId);
}

export async function deleteCommission(commissionId: string) {
  const user = await requireUser();
  await prisma.commission.deleteMany({ where: { id: commissionId, ownerId: user.id } });
  revalidateCommission(commissionId);
}
