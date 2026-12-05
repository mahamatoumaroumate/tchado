"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { saveProductImage, deleteProductImage } from "@/lib/upload";

const MAX_SUB_IMAGES = 8;

const schema = z.object({
  name: z.string().trim().min(2, "Name too short").max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use Latin letters and numbers (e.g. blue-shirt)"),
  description: z.string().trim().max(2000).optional(),
  price: z.coerce.number().int().min(0),
  currency: z.string().trim().toUpperCase().length(3),
  stock: z.coerce.number().int().min(0),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  categoryId: z.string().min(1, "Choose a category"),
  isFeatured: z.boolean(),
});

export type ActionState =
  | { errors?: Record<string, string[] | undefined>; message?: string }
  | undefined;

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function read(formData: FormData) {
  const raw = Object.fromEntries(formData) as Record<string, unknown>;
  const locale = /^[a-z]{2}$/.test(String(raw.locale ?? "")) ? String(raw.locale) : "fr";

  // Always clean the slug, whether typed by the admin or generated from the name
  raw.slug = slugify(String(raw.slug ?? "").trim() || String(raw.name ?? ""));

  // Unchecked checkboxes are simply absent from FormData; z.coerce.boolean would be wrong ("false" -> true)
  raw.isFeatured = ["on", "true"].includes(String(formData.get("isFeatured")));
  return { locale, parsed: schema.safeParse(raw) };
}

type Maybe = string | null | undefined;
const cleanup = (urls: Maybe[]) => Promise.all(urls.map((u) => deleteProductImage(u)));

// Main image (field name: "image")
async function readImage(formData: FormData): Promise<{ url?: string; error?: string }> {
  const f = formData.get("image");
  if (!(f instanceof File) || f.size === 0) return {};
  try {
    return { url: await saveProductImage(f) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// Sub images (field name: "images", multiple)
async function readSubImages(formData: FormData): Promise<{ urls: string[]; error?: string }> {
  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_SUB_IMAGES) return { urls: [], error: `Max ${MAX_SUB_IMAGES} extra images` };
  const urls: string[] = [];
  try {
    for (const f of files) urls.push(await saveProductImage(f));
  } catch (e) {
    await cleanup(urls); // roll back files already saved
    return { urls: [], error: (e as Error).message };
  }
  return { urls };
}

const isUnique = (e: unknown) => (e as { code?: string })?.code === "P2002";

function revalidate(locale: string) {
  revalidatePath(`/${locale}/admin/products`);
  revalidatePath(`/${locale}`); // storefront / featured section
}

export async function createProduct(_p: ActionState, formData: FormData): Promise<ActionState> {
  const { locale, parsed } = read(formData);
  await requireAdmin(locale);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const main = await readImage(formData);
  if (main.error) return { errors: { image: [main.error] } };

  const subs = await readSubImages(formData);
  if (subs.error) {
    await cleanup([main.url]);
    return { errors: { images: [subs.error] } };
  }

  try {
    await prisma.product.create({
      data: {
        ...parsed.data,
        description: parsed.data.description || null,
        imageUrl: main.url ?? null,
        images: { create: subs.urls.map((url, i) => ({ url, sortOrder: i })) },
      },
    });
  } catch (e) {
    await cleanup([main.url, ...subs.urls]); // don't leave orphan files
    if (isUnique(e)) return { errors: { slug: ["Slug already used"] } };
    return { message: "Could not create product." };
  }
  revalidate(locale);
  redirect(`/${locale}/admin/products`);
}

export async function updateProduct(id: string, _p: ActionState, formData: FormData): Promise<ActionState> {
  const { locale, parsed } = read(formData);
  await requireAdmin(locale);
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const existing = await prisma.product.findUnique({
    where: { id },
    select: { imageUrl: true, images: { select: { id: true, url: true, sortOrder: true } } },
  });
  if (!existing) return { message: "Product not found." };

  // ids of existing sub-images the admin ticked "remove" on
  const removeIds = formData.getAll("removeImageIds").map(String);
  const removed = existing.images.filter((i) => removeIds.includes(i.id));
  const kept = existing.images.filter((i) => !removeIds.includes(i.id));

  const main = await readImage(formData);
  if (main.error) return { errors: { image: [main.error] } };

  const subs = await readSubImages(formData);
  if (subs.error) {
    await cleanup([main.url]);
    return { errors: { images: [subs.error] } };
  }
  if (kept.length + subs.urls.length > MAX_SUB_IMAGES) {
    await cleanup([main.url, ...subs.urls]);
    return { errors: { images: [`Max ${MAX_SUB_IMAGES} extra images`] } };
  }

  const nextOrder = kept.reduce((m, i) => Math.max(m, i.sortOrder), -1) + 1;

  try {
    await prisma.product.update({
      where: { id },
      data: {
        ...parsed.data,
        description: parsed.data.description || null,
        imageUrl: main.url ?? existing.imageUrl ?? null, // keep old main image if none uploaded
        images: {
          deleteMany: { id: { in: removeIds } }, // scoped to this product's images
          create: subs.urls.map((url, i) => ({ url, sortOrder: nextOrder + i })),
        },
      },
    });
  } catch (e) {
    await cleanup([main.url, ...subs.urls]);
    if (isUnique(e)) return { errors: { slug: ["Slug already used"] } };
    return { message: "Could not update product." };
  }

  // only after the DB succeeded: delete replaced main image + removed sub-image files
  await cleanup([main.url ? existing.imageUrl : null, ...removed.map((i) => i.url)]);
  revalidate(locale);
  redirect(`/${locale}/admin/products`);
}

export async function deleteProduct(id: string, locale: string) {
  await requireAdmin(locale);
  // ProductImage rows cascade in the DB, but the files on disk/storage do not
  const product = await prisma.product.delete({
    where: { id },
    select: { imageUrl: true, images: { select: { url: true } } },
  });
  await cleanup([product.imageUrl, ...product.images.map((i) => i.url)]);
  revalidate(locale);
}