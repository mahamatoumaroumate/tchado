import type { Prisma } from "@/src/generated/prisma/client";

/** Promotions that are enabled and currently inside their date window. */
export function liveWhere(now: Date): Prisma.PromotionWhereInput {
  return { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } };
}

export const promoSelect = { discountType: true, discountValue: true } as const;