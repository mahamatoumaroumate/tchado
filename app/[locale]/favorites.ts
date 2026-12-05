"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";

export async function toggleFavorite(productId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "unauthenticated" } as const;

  const { count } = await prisma.favorite.deleteMany({
    where: { userId: user.id, productId },
  });

  let favorited = false;

  if (count === 0) {
    await prisma.favorite.createMany({
      data: [{ userId: user.id, productId }],
      skipDuplicates: true,
    });
    favorited = true;
  }

  // Clears the client-side router cache so other pages (home, categories…)
  // fetch fresh favorite state when you navigate back to them.
  revalidatePath("/", "layout");

  return { ok: true, favorited } as const;
}