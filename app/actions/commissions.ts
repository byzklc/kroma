"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { commissionSchema } from "@/lib/validations/commission";
import { isStatus } from "@/lib/commission";
import type { FormState } from "@/app/actions/artworks";

function toData(d: ReturnType<typeof commissionSchema.parse>) {
  return {
    title: d.title,
    clientName: d.clientName,
    clientContact: d.clientContact ?? null,
    category: d.category,
    price: d.price,
    currency: d.currency,
    status: d.status,
    deadline: d.deadline ?? null,
    referenceUrl: d.referenceUrl ?? null,
    notes: d.notes ?? null,
  };
}

export async function createCommission(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = commissionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  await prisma.commission.create({ data: { ...toData(parsed.data), ownerId: user.id } });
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

  const { count } = await prisma.commission.updateMany({
    where: { id: commissionId, ownerId: user.id },
    data: toData(parsed.data),
  });
  if (count === 0) return { error: "Bu komisyonu düzenleme yetkin yok." };

  revalidatePath("/studio");
  return { ok: true };
}

export async function updateCommissionStatus(commissionId: string, status: string) {
  const user = await requireUser();
  if (!isStatus(status)) return;
  await prisma.commission.updateMany({ where: { id: commissionId, ownerId: user.id }, data: { status } });
  revalidatePath("/studio");
}

export async function deleteCommission(commissionId: string) {
  const user = await requireUser();
  await prisma.commission.deleteMany({ where: { id: commissionId, ownerId: user.id } });
  revalidatePath("/studio");
}
