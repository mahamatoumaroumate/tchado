"use client";

import { useTransition } from "react";
import { deleteProduct } from "./actions";

export function DeleteButton({ id, name, locale }: { id: string; name: string; locale: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => confirm(`Delete "${name}"?`) && start(() => deleteProduct(id, locale))}
      className="text-red-600 hover:underline disabled:opacity-50"
    >
      {pending ? "…" : "Delete"}
    </button>
  );
}