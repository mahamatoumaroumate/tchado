import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { createProduct } from "../actions";
import { ProductForm } from "../product-form";

export default function NewProductPage(props: { params: Promise<{ locale: string }> }) {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-gray-500">Loading…</div>}>
      <NewProductContent {...props} />
    </Suspense>
  );
}

async function NewProductContent({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await requireAdmin(locale);
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Add product</h1>
      <ProductForm locale={locale} action={createProduct} categories={categories} />
    </div>
  );
}