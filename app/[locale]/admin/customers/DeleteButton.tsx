"use client";

import { useState, useTransition } from "react";

import { deleteCustomer } from "./actions";

export function DeleteButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
          start(async () => {
            const res = await deleteCustomer(id);
            setError(res?.error);
          });
        }}
        className="rounded-lg border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && <span className="mt-1 max-w-48 text-xs text-red-600">{error}</span>}
    </div>
  );
}
