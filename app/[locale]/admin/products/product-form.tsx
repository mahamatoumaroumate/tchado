"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { ActionState } from "./actions";
import { createCategory } from "./category-actions";

type Cat = { id: string; name: string };

type Props = {
  locale: string;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  categories: Cat[];
  product?: {
    name: string; slug: string; description: string | null; price: number;
    currency: string; stock: number; status: string; categoryId: string;
    isFeatured: boolean;
    imageUrl: string | null;
    images: { id: string; url: string }[];
  };
};

type Picked = { file: File; url: string };

const cls = "w-full rounded-md border px-3 py-2 text-sm";
const fileCls = "w-full text-sm file:mr-3 file:rounded-md file:border file:bg-gray-50 file:px-3 file:py-2";
const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX_SUB_IMAGES = 8;

// same rules as the server: "Blue Shirt_2!" -> "blue-shirt-2"
const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// object-URL preview for the main image
function usePreviews() {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const set = (files: FileList | null) =>
    setUrls(files ? Array.from(files).map((f) => URL.createObjectURL(f)) : []);
  return [urls, set] as const;
}

export function ProductForm({ locale, action, categories, product }: Props) {
  // Text fields are controlled, so what the admin typed survives a failed submit
  // (React resets uncontrolled inputs after a form action)
  const [v, setV] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    price: String(product?.price ?? 0),
    currency: product?.currency ?? "XAF",
    stock: String(product?.stock ?? 0),
    status: product?.status ?? "DRAFT",
    isFeatured: product?.isFeatured ?? false,
  });
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) =>
    setV((prev) => ({ ...prev, [k]: val }));

  // Extra images live in state (not in the <input>) so several picks accumulate
  const [subs, setSubs] = useState<Picked[]>([]);
  const subsRef = useRef<Picked[]>([]);
  const [mainPreview, setMainPreview] = usePreviews();

  // Categories: server list + any created from this form
  const [created, setCreated] = useState<Cat[]>([]);
  const allCategories = [...categories, ...created.filter((c) => !categories.some((x) => x.id === c.id))];
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [catError, setCatError] = useState<string | null>(null);
  const [catPending, startCat] = useTransition();

  const [state, formAction, pending] = useActionState(
    async (prev: ActionState, fd: FormData) => {
      subsRef.current.forEach((s) => fd.append("images", s.file));
      return action(prev, fd);
    },
    undefined,
  );

  const err = (f: string) =>
    state?.errors?.[f]?.[0] ? <p className="mt-1 text-xs text-red-600">{state.errors[f]![0]}</p> : null;

  const mainSrc = mainPreview[0] ?? product?.imageUrl;

  function setPicked(next: Picked[]) {
    subsRef.current = next;
    setSubs(next);
  }

  function addSubs(e: React.ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (!list) return;
    const id = (f: File) => `${f.name}-${f.size}-${f.lastModified}`;
    const seen = new Set(subs.map((s) => id(s.file)));
    const added = Array.from(list)
      .filter((f) => !seen.has(id(f)))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));
    const merged = [...subs, ...added];
    merged.slice(MAX_SUB_IMAGES).forEach((s) => URL.revokeObjectURL(s.url)); // dropped by the cap
    setPicked(merged.slice(0, MAX_SUB_IMAGES));
    e.target.value = ""; // lets the same file be picked again later
  }

  function removeSub(i: number) {
    URL.revokeObjectURL(subs[i].url);
    setPicked(subs.filter((_, j) => j !== i));
  }

  function addCategory() {
    setCatError(null);
    startCat(async () => {
      const res = await createCategory(locale, newName);
      if (!res.category) {
        setCatError(res.error ?? "Could not add category.");
        return;
      }
      const cat = res.category;
      setCreated((c) => (c.some((x) => x.id === cat.id) ? c : [...c, cat]));
      setCategoryId(cat.id); // select it right away
      setNewName("");
      setAdding(false);
    });
  }

  return (
    <form action={formAction} className="space-y-4 rounded-lg border bg-white p-6">
      <input type="hidden" name="locale" value={locale} />
      {state?.message && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{state.message}</p>}

      <div><label className="text-sm font-medium">Name</label>
        <input name="name" value={v.name} onChange={(e) => set("name", e.target.value)} required className={cls} />{err("name")}</div>

      <div><label className="text-sm font-medium">Slug</label>
        <input
          name="slug"
          value={v.slug}
          onChange={(e) => set("slug", e.target.value)}
          onBlur={() => set("slug", slugify(v.slug))} // show the cleaned version, e.g. "Blue Shirt" -> "blue-shirt"
          placeholder="Auto from name if empty"
          className={cls}
        />{err("slug")}</div>

      <div><label className="text-sm font-medium">Description</label>
        <textarea name="description" rows={4} value={v.description} onChange={(e) => set("description", e.target.value)} className={cls} />{err("description")}</div>

      {/* Main image */}
      <div>
        <label className="text-sm font-medium">Main image</label>
        {mainSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mainSrc} alt="" className="mb-2 h-24 w-24 rounded-md border object-cover" />
        )}
        <input name="image" type="file" accept={ACCEPT} onChange={(e) => setMainPreview(e.target.files)} className={fileCls} />
        {err("image")}
        {product?.imageUrl && <p className="mt-1 text-xs text-gray-500">Choose a file only if you want to replace it.</p>}
      </div>

      {/* Extra images */}
      <div>
        <label className="text-sm font-medium">Extra images <span className="font-normal text-gray-500">(optional, max {MAX_SUB_IMAGES})</span></label>

        {product && product.images.length > 0 && (
          <div className="mb-2">
            <div className="flex flex-wrap gap-3">
              {product.images.map((img) => (
                <label key={img.id} className="relative cursor-pointer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" className="h-20 w-20 rounded-md border object-cover" />
                  <input type="checkbox" name="removeImageIds" value={img.id} className="absolute left-1 top-1" />
                </label>
              ))}
            </div>
            <p className="mt-1 text-xs text-gray-500">Tick an image to remove it when you save.</p>
          </div>
        )}

        {/* no name attribute: the files are appended from state on submit */}
        <input type="file" accept={ACCEPT} multiple onChange={addSubs} className={fileCls} />

        {subs.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-3">
            {subs.map((s, i) => (
              <div key={s.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.url} alt="" className="h-20 w-20 rounded-md border object-cover" />
                <button
                  type="button"
                  onClick={() => removeSub(i)}
                  className="absolute -right-2 -top-2 h-5 w-5 rounded-full bg-black text-xs text-white"
                  aria-label="Remove image"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="mt-1 text-xs text-gray-500">{subs.length}/{MAX_SUB_IMAGES} selected</p>
        {err("images")}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div><label className="text-sm font-medium">Price</label>
          <input name="price" type="number" min={0} value={v.price} onChange={(e) => set("price", e.target.value)} className={cls} />{err("price")}</div>
        <div><label className="text-sm font-medium">Currency</label>
          <input name="currency" maxLength={3} value={v.currency} onChange={(e) => set("currency", e.target.value)} className={cls} />{err("currency")}</div>
        <div><label className="text-sm font-medium">Stock</label>
          <input name="stock" type="number" min={0} value={v.stock} onChange={(e) => set("stock", e.target.value)} className={cls} />{err("stock")}</div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Category + inline "new category" */}
        <div>
          <label className="text-sm font-medium">Category</label>
          <select
            name="categoryId"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
            className={cls}
          >
            <option value="" disabled>Select…</option>
            {allCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {err("categoryId")}

          {!adding ? (
            <button type="button" onClick={() => setAdding(true)} className="mt-1 text-xs text-blue-600 hover:underline">
              + New category
            </button>
          ) : (
            <div className="mt-2 space-y-1">
              <div className="flex gap-2">
                {/* plain input (not a nested form); Enter adds the category instead of submitting the product */}
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCategory();
                    }
                  }}
                  placeholder="Category name"
                  autoFocus
                  className={cls}
                />
                <button
                  type="button"
                  onClick={addCategory}
                  disabled={catPending || newName.trim().length < 2}
                  className="rounded-md bg-black px-3 text-sm text-white disabled:opacity-50"
                >
                  {catPending ? "…" : "Add"}
                </button>
                <button
                  type="button"
                  onClick={() => { setAdding(false); setNewName(""); setCatError(null); }}
                  className="rounded-md border px-3 text-sm"
                >
                  Cancel
                </button>
              </div>
              {catError && <p className="text-xs text-red-600">{catError}</p>}
            </div>
          )}
        </div>

        <div><label className="text-sm font-medium">Status</label>
          <select name="status" value={v.status} onChange={(e) => set("status", e.target.value)} className={cls}>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>{err("status")}</div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="isFeatured"
          checked={v.isFeatured}
          onChange={(e) => set("isFeatured", e.target.checked)}
        />
        Featured product
      </label>

      <div className="flex justify-end gap-3">
        <Link href={`/${locale}/Admin/Products`} className="rounded-md border px-4 py-2 text-sm">Cancel</Link>
        <button disabled={pending} className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
          {pending ? "Saving…" : product ? "Save changes" : "Create product"}
        </button>
      </div>
    </form>
  );
}