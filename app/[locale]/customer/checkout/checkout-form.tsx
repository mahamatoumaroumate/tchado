"use client";

import { useActionState, useState } from "react";

import { placeOrder, type OrderState } from "@/lib/customer-actions";

export type CheckoutText = {
  name: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
  notesHint: string;
  place: string;
  placing: string;
  payment: string;
  invalid: string;
  errors: { empty: string; stock: string; failed: string };
};

const inputCls = "w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#123B46]";

export function CheckoutForm({
  locale,
  defaultName,
  t,
}: {
  locale: string;
  defaultName: string;
  t: CheckoutText;
}) {
  const [state, action, pending] = useActionState<OrderState, FormData>(placeOrder, undefined);

  // controlled, so what was typed survives a failed submit
  const [v, setV] = useState({
    shippingName: defaultName,
    shippingPhone: "",
    shippingAddress: "",
    shippingCity: "",
    notes: "",
  });
  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setV((prev) => ({ ...prev, [key]: e.target.value }));

  const bad = (key: "shippingName" | "shippingPhone" | "shippingAddress" | "shippingCity") =>
    state?.fields?.[key] ? "border-red-400" : "border-gray-200";

  const message =
    state?.error === "invalid"
      ? t.invalid
      : state?.error
        ? t.errors[state.error]
        : null;

  return (
    <form action={action} className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-4">
      <input type="hidden" name="locale" value={locale} />

      <label className="block space-y-1">
        <span className="text-sm font-semibold text-[#123B46]">{t.name}</span>
        <input
          name="shippingName"
          value={v.shippingName}
          onChange={set("shippingName")}
          autoComplete="name"
          required
          className={`${inputCls} ${bad("shippingName")}`}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-semibold text-[#123B46]">{t.phone}</span>
        <input
          name="shippingPhone"
          type="tel"
          inputMode="tel"
          value={v.shippingPhone}
          onChange={set("shippingPhone")}
          autoComplete="tel"
          placeholder="+235 …"
          required
          className={`${inputCls} ${bad("shippingPhone")}`}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 sm:col-span-2">
          <span className="text-sm font-semibold text-[#123B46]">{t.address}</span>
          <input
            name="shippingAddress"
            value={v.shippingAddress}
            onChange={set("shippingAddress")}
            autoComplete="street-address"
            required
            className={`${inputCls} ${bad("shippingAddress")}`}
          />
        </label>

        <label className="block space-y-1 sm:col-span-2">
          <span className="text-sm font-semibold text-[#123B46]">{t.city}</span>
          <input
            name="shippingCity"
            value={v.shippingCity}
            onChange={set("shippingCity")}
            autoComplete="address-level2"
            required
            className={`${inputCls} ${bad("shippingCity")}`}
          />
        </label>
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-semibold text-[#123B46]">
          {t.notes} <span className="font-normal text-gray-400">({t.notesHint})</span>
        </span>
        <textarea
          name="notes"
          rows={3}
          maxLength={500}
          value={v.notes}
          onChange={set("notes")}
          className={`${inputCls} border-gray-200`}
        />
      </label>

      <p className="rounded-lg bg-[#F6F2E9] px-3 py-2 text-xs font-semibold text-[#123B46]">{t.payment}</p>

      {message && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          {message}
        </p>
      )}

      <button
        disabled={pending}
        className="w-full rounded-xl bg-[#123B46] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#1B5361] disabled:opacity-60 max-[430px]:text-base"
      >
        {pending ? t.placing : t.place}
      </button>
    </form>
  );
}
