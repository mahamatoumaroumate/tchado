"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const AVATAR_PREFIX = "/api/admin/avatar?file=";

type Msg = { ok: boolean; text: string } | null;

/** Center-crop to a square and downscale, so uploads stay small. */
async function resizeToBlob(file: File, size = 256): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const sx = (bmp.width - side) / 2;
  const sy = (bmp.height - side) / 2;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.drawImage(bmp, sx, sy, side, side, 0, 0, size, size);

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not process image."))),
      "image/jpeg",
      0.85
    )
  );
}

/** If the old avatar is one of our uploaded files, remove it from disk. */
async function removeStoredFile(url: string | null) {
  if (!url?.startsWith(AVATAR_PREFIX)) return;
  const file = url.slice(AVATAR_PREFIX.length);
  await fetch(`/api/admin/avatar?file=${encodeURIComponent(file)}`, {
    method: "DELETE",
  }).catch(() => {});
}

export function ProfileForm({
  name: initialName,
  image: initialImage,
}: {
  name: string;
  image: string | null;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialName);
  const [image, setImage] = useState<string | null>(initialImage);
  const [imgBroken, setImgBroken] = useState(false);

  const [savingName, setSavingName] = useState(false);
  const [busyImage, setBusyImage] = useState(false);
  const [nameMsg, setNameMsg] = useState<Msg>(null);
  const [imageMsg, setImageMsg] = useState<Msg>(null);

  const showImage = !!image && !imgBroken;

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file later
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return setImageMsg({ ok: false, text: "Please choose an image file." });
    }
    if (file.size > 10 * 1024 * 1024) {
      return setImageMsg({ ok: false, text: "Image must be under 10 MB." });
    }

    setBusyImage(true);
    setImageMsg(null);
    try {
      const blob = await resizeToBlob(file);
      const body = new FormData();
      body.append("file", blob, "avatar.jpg");

      const res = await fetch("/api/admin/avatar", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");

      const { error } = await authClient.updateUser({ image: data.url });
      if (error) throw new Error(error.message ?? "Could not save picture.");

      const previous = image;
      setImage(data.url);
      setImgBroken(false);
      setImageMsg({ ok: true, text: "Profile picture updated." });
      await removeStoredFile(previous);
      router.refresh();
    } catch (err) {
      setImageMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setBusyImage(false);
    }
  }

  async function onDeleteImage() {
    if (!image) return;
    if (!window.confirm("Delete your profile picture?")) return;

    setBusyImage(true);
    setImageMsg(null);
    const { error } = await authClient.updateUser({ image: null });
    if (error) {
      setBusyImage(false);
      return setImageMsg({
        ok: false,
        text: error.message ?? "Could not delete picture.",
      });
    }

    await removeStoredFile(image);
    setImage(null);
    setImgBroken(false);
    setBusyImage(false);
    setImageMsg({ ok: true, text: "Profile picture deleted." });
    router.refresh();
  }

  async function onSaveName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      return setNameMsg({ ok: false, text: "Name must be at least 2 characters." });
    }

    setSavingName(true);
    setNameMsg(null);
    const { error } = await authClient.updateUser({ name: trimmed });
    setSavingName(false);

    if (error) {
      setNameMsg({ ok: false, text: error.message ?? "Could not update name." });
    } else {
      setNameMsg({ ok: true, text: "Name updated." });
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Avatar */}
      <div className="space-y-3">
        <div className="flex items-center gap-4">
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image!}
              alt="Admin avatar"
              onError={() => setImgBroken(true)}
              className="size-20 rounded-full border object-cover"
            />
          ) : (
            <div className="flex size-20 items-center justify-center rounded-full bg-neutral-200 text-xl font-semibold">
              {name.trim().slice(0, 2).toUpperCase() || "?"}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyImage}
              onClick={() => fileRef.current?.click()}
              className="rounded-lg border px-3 py-2 text-sm hover:bg-neutral-50 disabled:opacity-50"
            >
              {busyImage ? "Working…" : image ? "Change picture" : "Upload picture"}
            </button>
            {image && (
              <button
                type="button"
                disabled={busyImage}
                onClick={onDeleteImage}
                className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                Delete picture
              </button>
            )}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onPickFile}
            className="hidden"
          />
        </div>

        <p className="text-xs text-neutral-500">
          JPEG, PNG or WebP. It is cropped to a square automatically.
        </p>
        {imgBroken && (
          <p className="text-xs text-red-600">The current picture could not be loaded.</p>
        )}
        {imageMsg && (
          <p className={`text-sm ${imageMsg.ok ? "text-green-600" : "text-red-600"}`}>
            {imageMsg.text}
          </p>
        )}
      </div>

      {/* Name */}
      <form onSubmit={onSaveName} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        {nameMsg && (
          <p className={`text-sm ${nameMsg.ok ? "text-green-600" : "text-red-600"}`}>
            {nameMsg.text}
          </p>
        )}

        <button
          disabled={savingName}
          className="rounded-lg bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {savingName ? "Saving…" : "Save name"}
        </button>
      </form>
    </div>
  );
}