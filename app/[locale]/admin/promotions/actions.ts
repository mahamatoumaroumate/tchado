"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "../require-admin";

export type PromotionInput = {
  name: string;
  description: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  startsAt: string; // ISO string
  endsAt: string; // ISO string
  isActive: boolean;
  productIds: string[];
};

export type ActionResult = { ok: true } | { ok: false; error: string };

async function validate(input: PromotionInput): Promise<string | null> {
  if (input.name.trim().length < 2) return "Name must be at least 2 characters.";
  if (!["PERCENT", "FIXED"].includes(input.discountType)) return "Invalid discount type.";
  if (!Number.isInteger(input.discountValue) || input.discountValue <= 0) {
    return "Discount must be a positive whole number.";
  }
  if (input.discountType === "PERCENT" && input.discountValue > 99) {
    return "Percentage must be between 1 and 99.";
  }

  const start = new Date(input.startsAt);
  const end = new Date(input.endsAt);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return "Invalid dates.";
  if (end <= start) return "End date must be after the start date.";

  if (input.productIds.length === 0) return "Select at least one product.";

  const products = await prisma.product.findMany({
    where: { id: { in: input.productIds } },
    select: { price: true },
  });
  if (products.length !== input.productIds.length) {
    return "Some selected products no longer exist.";
  }
  if (input.discountType === "FIXED") {
    const min = Math.min(...products.map((p) => p.price));
    if (input.discountValue >= min) {
      return `A fixed discount must be lower than the cheapest selected product (${min}).`;
    }
  }
  return null;
}

export async function savePromotion(
  id: string | null,
  input: PromotionInput
): Promise<ActionResult> {
  await requireAdmin();

  const error = await validate(input);
  if (error) return { ok: false, error };

  const data = {
    name: input.name.trim(),
    description: input.description.trim() || null,
    discountType: input.discountType,
    discountValue: input.discountValue,
    startsAt: new Date(input.startsAt),
    endsAt: new Date(input.endsAt),
    isActive: input.isActive,
  };
  const productRefs = input.productIds.map((pid) => ({ id: pid }));

  if (id) {
    await prisma.promotion.update({
      where: { id },
      data: { ...data, products: { set: productRefs } },
    });
  } else {
    await prisma.promotion.create({
      data: { ...data, products: { connect: productRefs } },
    });
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function togglePromotion(id: string, isActive: boolean) {
  await requireAdmin();
  await prisma.promotion.update({ where: { id }, data: { isActive } });
  revalidatePath("/", "layout");
}

export async function deletePromotion(id: string) {
  await requireAdmin();
  await prisma.promotion.delete({ where: { id } });
  revalidatePath("/", "layout");
}