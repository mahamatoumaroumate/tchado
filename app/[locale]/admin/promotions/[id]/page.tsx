import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ExternalLink } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "../../require-admin";
import { PromotionForm } from "../promotion-form";

type Props = { params: Promise<{ locale: string; id: string }> };

export default function EditPromotionPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 p-6">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-gray-200" />
          <div className="h-40 animate-pulse rounded-xl bg-gray-200" />
        </div>
      }
    >
      <EditPromotionContent params={params} />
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

async function EditPromotionContent({ params }: Props) {
  await connection();
  await requireAdmin();

  const { locale, id } = await params;
  const now = new Date();

  const [promotion, products] = await Promise.all([
    prisma.promotion.findUnique({
      where: { id },
      include: { products: { select: { id: true } } },
    }),
    prisma.product.findMany({
      where: { status: { not: "ARCHIVED" } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, price: true, imageUrl: true },
    }),
  ]);

  if (!promotion) notFound();

  const status = getStatus(promotion, now);
  const dateFmt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const summary = [
    {
      label: "Discount",
      value:
        promotion.discountType === "PERCENT"
          ? `-${promotion.discountValue}%`
          : `-${promotion.discountValue} XAF`,
    },
    { label: "Products", value: String(promotion.products.length) },
    { label: "Starts", value: dateFmt.format(promotion.startsAt) },
    { label: "Ends", value: dateFmt.format(promotion.endsAt) },
  ];

  return (
    <div className="space-y-6 p-6">
      <Link
        href={`/${locale}/admin/promotions`}
        className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-black"
      >
        <ArrowLeft size={16} className="rtl:rotate-180" />
        Back to promotions
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{promotion.name}</h1>
          <span className={`rounded-full px-2.5 py-0.5 text-xs ${status.cls}`}>
            {status.label}
          </span>
        </div>

        {status.label === "Live" && (
          <Link
            href={`/${locale}/promotions?promo=${promotion.id}`}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-neutral-50"
          >
            View on store
            <ExternalLink size={14} />
          </Link>
        )}
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((s) => (
          <div key={s.label} className="rounded-xl border p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className="mt-1 text-lg font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Edit form */}
      <PromotionForm
        products={products}
        initial={{
          id: promotion.id,
          name: promotion.name,
          description: promotion.description ?? "",
          discountType: promotion.discountType,
          discountValue: promotion.discountValue,
          startsAt: promotion.startsAt.toISOString(),
          endsAt: promotion.endsAt.toISOString(),
          isActive: promotion.isActive,
          productIds: promotion.products.map((p) => p.id),
        }}
      />
    </div>
  );
}