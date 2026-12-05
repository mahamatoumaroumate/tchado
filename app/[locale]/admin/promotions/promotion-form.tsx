"use client";

import { useMemo, useState, useSyncExternalStore, useTransition } from "react";import { useParams, useRouter } from "next/navigation";
import { discountedPrice } from "@/lib/pricing";
import { savePromotion } from "./actions";

export type ProductOption = {
  id: string;
  name: string;
  price: number;
  imageUrl: string | null;
};

export type PromotionInitial = {
  id: string;
  name: string;
  description: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  startsAt: string; // ISO
  endsAt: string; // ISO
  isActive: boolean;
  productIds: string[];
};

const pad = (n: number) => String(n).padStart(2, "0");
function toLocalInput(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function PromotionForm({
  products,
  initial,
}: {
  products: ProductOption[];
  initial?: PromotionInitial;
}) {
  const router = useRouter();
  const { locale } = useParams<{ locale: string }>();
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">(
    initial?.discountType ?? "PERCENT"
  );
  const [discountValue, setDiscountValue] = useState(
    initial ? String(initial.discountValue) : ""
  );
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [selected, setSelected] = useState<string[]>(initial?.productIds ?? []);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  

  // Dates are filled on the client so they use the browser's timezone
// true only in the browser after hydration, so timezone-dependent values never mismatch SSR
const mounted = useSyncExternalStore(
  () => () => {},
  () => true,
  () => false
);

// timezone-agnostic "now" captured once
const [defaultNow] = useState(() => Date.now());
const DAY = 24 * 60 * 60 * 1000;

// null = the admin hasn't edited the field yet, so show the default
const [startsEdit, setStartsEdit] = useState<string | null>(null);
const [endsEdit, setEndsEdit] = useState<string | null>(null);

const startsAt =
  startsEdit ??
  (mounted ? toLocalInput(new Date(initial ? initial.startsAt : defaultNow)) : "");
const endsAt =
  endsEdit ??
  (mounted
    ? toLocalInput(new Date(initial ? initial.endsAt : defaultNow + 7 * DAY))
    : "");

  const filtered = useMemo(
    () =>
      products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase())),
    [products, search]
  );

  const valueNum = Number(discountValue);
  const validValue = Number.isInteger(valueNum) && valueNum > 0;
  const fmt = new Intl.NumberFormat("fr-FR");

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function selectVisible() {
    setSelected((s) => Array.from(new Set([...s, ...filtered.map((p) => p.id)])));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await savePromotion(initial?.id ?? null, {
        name,
        description,
        discountType,
        discountValue: valueNum,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        isActive,
        productIds: selected,
      });

      if (!res.ok) return setError(res.error);
      const start = new Date(startsAt);
const end = new Date(endsAt);
if (isNaN(start.getTime()) || isNaN(end.getTime())) {
  return setError("Please enter valid start and end dates.");
}
      router.push(`/${locale}/admin/promotions`);
      router.refresh();
    });
  }

  const input = "w-full rounded-lg border px-3 py-2 text-sm";
  const label = "mb-1 block text-sm font-medium";

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6">
      <div className="space-y-4 rounded-xl border p-6">
        <div>
          <label className={label}>Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Black Friday"
            className={input}
          />
        </div>

        <div>
          <label className={label}>Description (optional)</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Shown on the storefront banner"
            className={input}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label}>Discount type</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED")}
              className={input}
            >
              <option value="PERCENT">Percentage (%)</option>
              <option value="FIXED">Fixed amount (XAF)</option>
            </select>
          </div>
          <div>
            <label className={label}>
              {discountType === "PERCENT" ? "Percentage off (1–99)" : "Amount off (XAF)"}
            </label>
            <input
              type="number"
              min={1}
              max={discountType === "PERCENT" ? 99 : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              required
              className={input}
            />
          </div>
          <div>
            <label className={label}>Starts</label>
           <input
  type="datetime-local"
  value={startsAt}
  onChange={(e) => setStartsEdit(e.target.value)}
  required
  className={input}
/>
          </div>
          <div>
            <label className={label}>Ends</label>
          <input
  type="datetime-local"
  value={endsAt}
  onChange={(e) => setEndsEdit(e.target.value)}
  required
  className={input}
/>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Active (uncheck to hide it without deleting)
        </label>
      </div>

      <div className="space-y-3 rounded-xl border p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">
            Products <span className="text-neutral-500">({selected.length} selected)</span>
          </h2>
          <div className="flex gap-3 text-xs">
            <button type="button" onClick={selectVisible} className="underline">
              Select all shown
            </button>
            <button type="button" onClick={() => setSelected([])} className="text-red-600 underline">
              Clear
            </button>
          </div>
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products…"
          className={input}
        />

        <div className="max-h-80 divide-y overflow-y-auto rounded-lg border">
          {filtered.length === 0 && (
            <p className="p-4 text-center text-sm text-neutral-500">No products found.</p>
          )}
          {filtered.map((p) => {
            const checked = selected.includes(p.id);
            const preview =
              checked && validValue
                ? discountedPrice(p.price, { discountType, discountValue: valueNum })
                : null;
            return (
              <label
                key={p.id}
                className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-neutral-50"
              >
                <input type="checkbox" checked={checked} onChange={() => toggle(p.id)} />
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="size-9 rounded object-cover" />
                ) : (
                  <div className="size-9 rounded bg-neutral-200" />
                )}
                <span className="flex-1 truncate">{p.name}</span>
                <span className="text-neutral-500">
                  {preview !== null ? (
                    <>
                      <s>{fmt.format(p.price)}</s>{" "}
                      <b className="text-green-700">{fmt.format(preview)}</b>
                    </>
                  ) : (
                    fmt.format(p.price)
                  )}{" "}
                  XAF
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button
          disabled={pending}
          className="rounded-lg bg-black px-5 py-2 text-sm text-white disabled:opacity-50"
        >
          {pending ? "Saving…" : initial ? "Save changes" : "Create promotion"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border px-5 py-2 text-sm"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}