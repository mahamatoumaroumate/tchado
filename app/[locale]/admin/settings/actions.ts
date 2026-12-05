"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "../require-admin";

export type ProfileState = { ok: boolean; message: string } | null;

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  const session = await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const imageRaw = String(formData.get("image") ?? "").trim();

  if (name.length < 2) {
    return { ok: false, message: "Name must be at least 2 characters." };
  }
  if (imageRaw && !/^https?:\/\//i.test(imageRaw)) {
    return { ok: false, message: "Image must be a valid http(s) URL." };
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { name, image: imageRaw || null },
  });

  revalidatePath("/admin", "layout");
  return { ok: true, message: "Profile updated." };
}
