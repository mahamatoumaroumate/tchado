import Link from "next/link";
import { Suspense } from "react";
import { DeleteButton } from "./delete-button";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";

type SearchParams = Promise<{ q?: string; status?: string; featured?: string }>;

const STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;

const badge = {
  DRAFT: "bg-gray-100 text-gray-700",
  ACTIVE: "bg-green-100 text-green-700",
  ARCHIVED: "bg-amber-100 text-amber-700",
};

export default function ProductsPage(props: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading…</div>}>
      <ProductsContent {...props} />
    </Suspense>
  );
}

async function ProductsContent({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  await requireAdmin(locale);

  const { q, status, featured } = await searchParams;
  const statusFilter = STATUSES.find((s) => s === status);
  const featuredFilter = featured === "yes" ? true : featured === "no" ? false : undefined;

  const products = await prisma.product.findMany({
    where: {
      ...(statusFilter && { status: statusFilter }),
      ...(featuredFilter !== undefined && { isFeatured: featuredFilter }),
      ...(q && { name: { contains: q, mode: "insensitive" } }),
    },
    include: {
      category: { select: { name: true } },
      _count: { select: { images: true, favorites: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link href={`/${locale}/admin/promotions/new`} className="rounded-md bg-black px-4 py-2 text-sm text-white">
          Add New Promotions
        </Link>
        <Link href={`/${locale}/admin/products/new`} className="rounded-md bg-black px-4 py-2 text-sm text-white">
          Add product
        </Link>
      </div>

      <form className="flex flex-wrap gap-3">
        <input name="q" defaultValue={q} placeholder="Search…" className="rounded-md border px-3 py-2 text-sm" />
        <select name="status" defaultValue={statusFilter ?? ""} className="rounded-md border px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          name="featured"
          defaultValue={featuredFilter === undefined ? "" : featuredFilter ? "yes" : "no"}
          className="rounded-md border px-3 py-2 text-sm"
        >
          <option value="">Featured: any</option>
          <option value="yes">Featured only</option>
          <option value="no">Not featured</option>
        </select>
        <button className="rounded-md border px-4 py-2 text-sm">Filter</button>
      </form>

      <div className="overflow-hidden rounded-lg border bg-white">
        <table className="w-full text-start text-sm">
          <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3 text-start">Name</th>
              <th className="px-4 py-3 text-start">Category</th>
              <th className="px-4 py-3 text-start">Price</th>
              <th className="px-4 py-3 text-start">Stock</th>
              <th className="px-4 py-3 text-start">Status</th>
              <th className="px-4 py-3 text-start">Featured</th>
              <th className="px-4 py-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {products.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-gray-500">No products.</td>
              </tr>
            )}
            {products.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.imageUrl} alt="" className="h-10 w-10 rounded-md border object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded-md border bg-gray-100" />
                    )}
                    <div>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-gray-500">
                        /{p.slug}
                        {p._count.images > 0 && ` · +${p._count.images} images`}
                        {p._count.favorites > 0 && ` · ♥ ${p._count.favorites}`}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">{p.category.name}</td>
                <td className="px-4 py-3">
                  {new Intl.NumberFormat("fr-FR").format(p.price)} {p.currency}
                </td>
                <td className={`px-4 py-3 ${p.stock === 0 ? "text-red-600" : ""}`}>{p.stock}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge[p.status]}`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {p.isFeatured ? (
                    <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-800">
                      ★ Featured
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-4">
                    <Link href={`/${locale}/admin/products/${p.id}/edit`} className="text-blue-600 hover:underline">
                      Edit
                    </Link>
                    <DeleteButton id={p.id} name={p.name} locale={locale} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}