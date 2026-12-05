"use client";

import { useActionState } from "react";

import { updateMyName, type ProfileState } from "@/lib/customer-actions";

export function ProfileForm({
  name,
  t,
}: {
  name: string;
  t: { label: string; save: string; saving: string; saved: string; invalid: string };
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateMyName, undefined);

  return (
    <form action={action} className="space-y-3">
      <label className="block space-y-1">
        <span className="text-sm font-semibold text-[#123B46]">{t.label}</span>
        <input
          name="name"
          defaultValue={name}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#123B46]"
        />
      </label>

      {state?.error && <p className="text-sm font-semibold text-red-600">{t.invalid}</p>}
      {state?.ok && <p className="text-sm font-semibold text-green-700">{t.saved}</p>}

      <button
        disabled={pending}
        className="rounded-xl bg-[#123B46] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1B5361] disabled:opacity-60 max-[430px]:w-full"
      >
        {pending ? t.saving : t.save}
      </button>
    </form>
  );
}
