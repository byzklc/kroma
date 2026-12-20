"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { commissionSchema } from "@/lib/validations/commission";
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
    deadline: d.deadline ?? null,
    referenceUrl: d.referenceUrl ?? null,
    notes: d.notes ?? null,
  };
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

  revalidatePath("/studio");
  revalidatePath(`/track/${commissionId}`);
  return { ok: true };
}

export async function updateCommissionStatus(commissionId: string, status: string) {
  const user = await requireUser();
  if (!isStatus(status)) return;
  await prisma.commission.updateMany({ where: { id: commissionId, ownerId: user.id }, data: { status } });
  revalidatePath("/studio");
  revalidatePath(`/track/${commissionId}`);
}

export async function deleteCommission(commissionId: string) {
  const user = await requireUser();
  await prisma.commission.deleteMany({ where: { id: commissionId, ownerId: user.id } });
  revalidatePath("/studio");
  revalidatePath(`/track/${commissionId}`);
}
