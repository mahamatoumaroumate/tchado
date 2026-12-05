"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
// TODO: replace with your real auth check (see requireAdmin below)
// import { auth } from "@/lib/auth";
// import { headers } from "next/headers";

import { headers } from "next/headers";
import { auth } from "@/lib/auth"; // wherever your Better Auth instance lives

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }
}

export type ActionState = { error?: string } | undefined;

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const UPLOAD_URL_PREFIX = "/uploads/avatars/";

// Swap this function out if you move to S3 / Cloudinary / Vercel Blob.
async function saveImage(file: File): Promise<string> {
  const ext = IMAGE_TYPES[file.type];
  const dir = path.join(process.cwd(), "public", "uploads", "avatars");
  await mkdir(dir, { recursive: true });
  const filename = `${randomUUID()}.${ext}`;
  await writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
  return `${UPLOAD_URL_PREFIX}${filename}`;
}

async function removeOldImage(url: string | null) {
  if (!url?.startsWith(UPLOAD_URL_PREFIX)) return;
  const filename = path.basename(url); // basename blocks path tricks
  try {
    await unlink(path.join(process.cwd(), "public", "uploads", "avatars", filename));
  } catch {
    /* already gone */
  }
}

export async function updateCustomer(
  id: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const imageUrlInput = String(formData.get("image") ?? "").trim();
  const emailVerified = formData.get("emailVerified") === "on";
  const locale = String(formData.get("locale") ?? "");
  const file = formData.get("imageFile");

  if (name.length < 2) return { error: "Name must be at least 2 characters." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { error: "Enter a valid email address." };

  const taken = await prisma.user.findFirst({
    where: { email, NOT: { id } },
    select: { id: true },
  });
  if (taken) return { error: "That email is already used by another user." };

  const current = await prisma.user.findFirst({
    where: { id, role: "BUYER" },
    select: { image: true },
  });
  if (!current) return { error: "Customer not found." };

  // Decide the new image: uploaded file > URL field > (empty = remove)
  let image: string | null = imageUrlInput || null;

  if (file instanceof File && file.size > 0) {
    if (!IMAGE_TYPES[file.type])
      return { error: "Image must be PNG, JPG, WEBP or GIF." };
    if (file.size > MAX_IMAGE_BYTES)
      return { error: "Image must be 2 MB or smaller." };
    image = await saveImage(file);
  } else if (image && !/^(https?:\/\/|\/uploads\/avatars\/)/.test(image)) {
    return { error: "Image URL must start with http:// or https://." };
  }

  await prisma.user.update({
    where: { id },
    data: { name, email, emailVerified, image },
  });

  // clean up the previous uploaded file if it was replaced/removed
  if (current.image !== image) await removeOldImage(current.image);

  revalidatePath(`/${locale}/admin/customers`);
  redirect(`/${locale}/admin/customers`);
}

export async function deleteCustomer(id: string) {
  await requireAdmin();

  // Only BUYERs can be deleted from this screen (never admins/sellers).
  const user = await prisma.user.findFirst({
    where: { id, role: "BUYER" },
    select: { id: true, _count: { select: { orders: true } } },
  });
  if (!user) return { error: "Customer not found." };

  // Orders are usually financial records. Block deletion instead of
  // silently wiping them (or failing on a foreign key).
  if (user._count.orders > 0)
    return {
      error: `This customer has ${user._count.orders} order(s) and can't be deleted.`,
    };

  try {
    await prisma.user.delete({ where: { id } });
  } catch {
    return { error: "Could not delete this customer (related records exist)." };
  }

  revalidatePath("/admin/customers");
  return {};
}
