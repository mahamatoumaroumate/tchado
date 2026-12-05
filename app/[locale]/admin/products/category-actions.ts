"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const isUnique = (e: unknown) => (e as { code?: string })?.code === "P2002";

export type CategoryResult = {
  category?: { id: string; name: string };
  error?: string;
};

/** Creates a category from the product form. If the slug already exists, returns the existing one. */
export async function createCategory(locale: string, name: string): Promise<CategoryResult> {
  await requireAdmin(locale);

  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length < 2 || clean.length > 60) return { error: "Name must be 2–60 characters." };

  const slug = slugify(clean);
  if (!slug) return { error: "Use letters or numbers in the name." };

  try {
    const category = await prisma.category.create({
      data: { name: clean, slug },
      select: { id: true, name: true },
    });
    revalidatePath(`/${locale}/Admin/Products`);
    return { category };
  } catch (e) {
    if (isUnique(e)) {
      // same slug (e.g. "Shoes" vs "shoes"): reuse it instead of failing
      const existing = await prisma.category.findUnique({
        where: { slug },
        select: { id: true, name: true, isActive: true },
      });
      if (existing?.isActive) return { category: { id: existing.id, name: existing.name } };
      return { error: "A category with this name exists but is inactive." };
    }
    return { error: "Could not create category." };
  }
}