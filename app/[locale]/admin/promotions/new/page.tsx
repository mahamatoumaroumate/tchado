import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "../../require-admin";
import { PromotionForm } from "../../promotions/promotion-form";

export default function NewPromotionPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await connection();
  await requireAdmin();

  const products = await prisma.product.findMany({
    where: { status: { not: "ARCHIVED" } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, price: true, imageUrl: true },
  });

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold">New promotion</h1>
      <PromotionForm products={products} />
    </div>
  );
}