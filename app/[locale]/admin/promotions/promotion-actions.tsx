"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deletePromotion, togglePromotion } from "./actions";

export function PromotionActions({
  id,
  isActive,
  editHref,
}: {
  id: string;
  isActive: boolean;
  editHref: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex justify-end gap-2 text-xs">
      <Link href={editHref} className="rounded-lg border px-3 py-1.5 hover:bg-neutral-50">
        Edit
      </Link>
      <button
        disabled={pending}
        onClick={() => startTransition(() => togglePromotion(id, !isActive))}
        className="rounded-lg border px-3 py-1.5 hover:bg-neutral-50 disabled:opacity-50"
      >
        {isActive ? "Disable" : "Enable"}
      </button>
      <button
        disabled={pending}
        onClick={() => {
          if (window.confirm("Delete this promotion?")) {
            startTransition(() => deletePromotion(id));
          }
        }}
        className="rounded-lg border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  );
}