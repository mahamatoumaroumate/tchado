import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { ProductForm } from "../../product-form";
import { updateProduct } from "../../actions"; // check the name, see below

type Props = { params: Promise<{ locale: string; id: string }> };

export default function EditProductPage({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Props) {
  await connection();
  await requireAdmin();
  const { locale, id } = await params;

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true } },
      },
    }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Edit product</h1>
      <ProductForm
        locale={locale}
        categories={categories}
        action={updateProduct.bind(null, product.id)}
        product={{
          name: product.name,
          slug: product.slug,
          description: product.description,
          price: product.price,
          currency: product.currency,
          stock: product.stock,
          status: product.status,
          categoryId: product.categoryId,
          isFeatured: product.isFeatured,
          imageUrl: product.imageUrl,
          images: product.images,
        }}
      />
    </div>
  );
}