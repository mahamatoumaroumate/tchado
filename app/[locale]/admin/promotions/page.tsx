import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "../require-admin";
import { PromotionActions } from "./promotion-actions";

type Props = { params: Promise<{ locale: string }> };

export default function AdminPromotionsPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <PromotionsContent params={params} />
    </Suspense>
  );
}

function getStatus(
  p: { isActive: boolean; startsAt: Date; endsAt: Date },
  now: Date
) {
  if (!p.isActive) return { label: "Disabled", cls: "bg-neutral-100 text-neutral-600" };
  if (p.endsAt < now) return { label: "Expired", cls: "bg-red-100 text-red-700" };
  if (p.startsAt > now) return { label: "Scheduled", cls: "bg-blue-100 text-blue-700" };
  return { label: "Live", cls: "bg-green-100 text-green-700" };
}

async function PromotionsContent({ params }: Props) {
  await connection();
  await requireAdmin();
  const { locale } = await params;
  const now = new Date();

  const promotions = await prisma.promotion.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { products: true } } },
  });

  const dateFmt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Promotions</h1>
          <p className="text-sm text-neutral-500">
            Discounts shown to customers on the storefront.
          </p>
        </div>
        <Link
          href={`/${locale}/admin/promotions/new`}
          className="rounded-lg bg-black px-4 py-2 text-sm text-white"
        >
          New promotion
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Promotion</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 font-medium">Products</th>
              <th className="px-4 py-3 font-medium">Period</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {promotions.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                  No promotions yet.
                </td>
              </tr>
            )}
            {promotions.map((p) => {
              const status = getStatus(p, now);
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium">{p.name}</p>
                    {p.description && (
                      <p className="max-w-xs truncate text-neutral-500">{p.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {p.discountType === "PERCENT"
                      ? `-${p.discountValue}%`
                      : `-${p.discountValue} XAF`}
                  </td>
                  <td className="px-4 py-3">{p._count.products}</td>
                  <td className="px-4 py-3 text-neutral-500">
                    {dateFmt.format(p.startsAt)}
                    <br />→ {dateFmt.format(p.endsAt)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${status.cls}`}>
                      {status.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <PromotionActions
                      id={p.id}
                      isActive={p.isActive}
                      editHref={`/${locale}/admin/promotions/${p.id}`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}