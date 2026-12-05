"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";

import { updateCustomer, type ActionState } from "../../actions";

type Props = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  emailVerified: boolean;
};

function Avatar({
  src,
  name,
  size = "size-16",
}: {
  src: string;
  name: string;
  size?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        onError={() => setFailed(true)}
        className={`${size} rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      className={`${size} flex items-center justify-center rounded-full bg-neutral-200 text-lg font-medium`}
    >
      {(name || "?").slice(0, 2).toUpperCase()}
    </div>
  );
}

export function EditForm({ id, name, email, image, emailVerified }: Props) {
  const { locale } = useParams<{ locale: string }>();
  const [state, action, pending] = useActionState<ActionState, FormData>(
    updateCustomer.bind(null, id),
    undefined,
  );

  const fileRef = useRef<HTMLInputElement>(null);
  const [nameValue, setNameValue] = useState(name);
  const [imageUrl, setImageUrl] = useState(image ?? "");
  const [filePreview, setFilePreview] = useState<string | null>(null);

  // free the temporary blob URL when it changes / on unmount
  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  const preview = filePreview ?? imageUrl;

  function clearImage() {
    setImageUrl("");
    setFilePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="max-w-md space-y-6">
      {/* Current info */}
      <div className="flex items-center gap-4 rounded-xl border p-4">
        <Avatar src={image ?? ""} name={name} />
        <div className="min-w-0">
          <p className="truncate font-medium">{name}</p>
          <p className="truncate text-sm text-neutral-500">{email}</p>
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${
              emailVerified
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {emailVerified ? "Verified" : "Unverified"}
          </span>
        </div>
      </div>

      <form action={action} className="space-y-4">
        <input type="hidden" name="locale" value={locale} />

        <label className="block space-y-1">
          <span className="text-sm font-medium">Name</span>
          <input
            name="name"
            defaultValue={name}
            onChange={(e) => setNameValue(e.target.value)}
            required
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Email</span>
          <input
            name="email"
            type="email"
            defaultValue={email}
            required
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </label>

        <div className="space-y-3">
          <span className="text-sm font-medium">Profile image</span>

          <div className="flex items-center gap-4">
            <Avatar key={preview} src={preview} name={nameValue} />
            <div className="flex-1 space-y-2">
              <input
                ref={fileRef}
                name="imageFile"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setFilePreview(file ? URL.createObjectURL(file) : null);
                }}
                className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:bg-white file:px-3 file:py-1.5 file:text-sm"
              />
              <p className="text-xs text-neutral-500">
                PNG, JPG, WEBP or GIF, max 2 MB.
              </p>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs text-neutral-500">
              …or paste an image URL (ignored if you upload a file)
            </span>
            <input
              name="image"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://…"
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </label>

          {preview && (
            <button
              type="button"
              onClick={clearImage}
              className="text-xs text-red-600 underline"
            >
              Remove image
            </button>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            name="emailVerified"
            type="checkbox"
            defaultChecked={emailVerified}
          />
          Email verified
        </label>

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

        <div className="flex gap-2">
          <button
            disabled={pending}
            className="rounded-lg bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save changes"}
          </button>
          <Link
            href={`/${locale}/admin/customers`}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}