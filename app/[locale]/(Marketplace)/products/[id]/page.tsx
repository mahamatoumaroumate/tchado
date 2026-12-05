import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { liveWhere, promoSelect } from "@/lib/promotion";
import { bestPromotion } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { ProductGallery } from "@/components/product-gallery";
import { AddToCartButton } from "@/components/add-to-cart-button";

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

const formatPrice = (price: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-TD" : "fr-FR", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(price);

export default function SingleProductPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F8F8F5]">
          <span className="text-2xl font-black text-[#123B46]">
            TCHADO<span className="text-[#E9A83A]">.</span>
          </span>
        </main>
      }
    >
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Props) {
  const { locale, id } = await params;
  await connection();

  const isArabic = locale === "ar";

  const product = await prisma.product.findFirst({
    where: { id, status: "ACTIVE" },
    include: {
      category: { select: { name: true, slug: true } },
      images: {
        orderBy: { sortOrder: "asc" },
        select: { url: true },
      },
      promotions: { where: liveWhere(new Date()), select: promoSelect },
    },
  });

  if (!product) notFound();

  // Best live promotion price (if any)
  const { finalPrice, hasDiscount, percentOff } = bestPromotion(
    Number(product.price),
    product.promotions
  );

  // Is this product already in the logged-in user's favorites?
  const user = await getCurrentUser();
  const favorite = user
    ? await prisma.favorite.findUnique({
        where: {
          userId_productId: { userId: user.id, productId: product.id },
        },
        select: { productId: true },
      })
    : null;

  // Main image first, then sub-images (duplicates removed)
  const gallery = Array.from(
    new Set(
      [product.imageUrl, ...product.images.map((i) => i.url)].filter(
        (u): u is string => Boolean(u)
      )
    )
  );

  const t = isArabic
    ? { back: "العودة" }
    : { back: "Retour" };

  return (
    <main className="min-h-screen bg-[#F8F8F5]">
      <div className="mx-auto max-w-6xl px-4 py-8 max-[430px]:px-3 max-[430px]:py-4 lg:px-8">
        <Link
          href={`/${locale}`}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#123B46] hover:text-[#E85D3F] max-[430px]:mb-3 max-[430px]:py-1"
        >
          <ArrowLeft size={18} className="rtl:rotate-180" />
          {t.back}
        </Link>

        <div className="grid gap-8 rounded-3xl bg-white p-6 shadow-sm max-[430px]:gap-5 max-[430px]:rounded-2xl max-[430px]:p-4 md:grid-cols-2 lg:p-10">
          {/* Gallery + favorite */}
          <ProductGallery
            images={gallery}
            name={product.name}
            productId={product.id}
            initialFavorited={!!favorite}
            locale={locale}
          />

          {/* Details */}
          <div className="flex flex-col">
            <Link
              href={`/${locale}/categories/${product.category.slug}`}
              className="text-xs font-bold uppercase tracking-widest text-[#E85D3F]"
            >
              {product.category.name}
            </Link>

            <h1 className="mt-3 text-3xl font-black text-[#123B46] sm:text-4xl max-[430px]:mt-2 max-[430px]:text-2xl max-[430px]:leading-tight">
              {product.name}
            </h1>

            {/* Price (with promotion if any) */}
            <div className="mt-4 flex flex-wrap items-center gap-3 max-[430px]:mt-3 max-[430px]:gap-2">
              <p
                className={`text-3xl font-black max-[430px]:text-2xl ${
                  hasDiscount ? "text-[#E85D3F]" : "text-[#123B46]"
                }`}
              >
                {formatPrice(finalPrice, locale)}
              </p>

              {hasDiscount && (
                <>
                  <p className="text-xl text-gray-400 line-through max-[430px]:text-base">
                    {formatPrice(Number(product.price), locale)}
                  </p>
                  <span className="rounded-full bg-[#E85D3F] px-3 py-1 text-sm font-black text-white max-[430px]:px-2.5 max-[430px]:text-xs">
                    -{percentOff}%
                  </span>
                </>
              )}
            </div>

            {product.description && (
              <p className="mt-6 leading-7 text-gray-600 max-[430px]:mt-4 max-[430px]:text-sm max-[430px]:leading-6">
                {product.description}
              </p>
            )}

            {/* Logged-in customers add to their saved cart; visitors are sent to log in */}
            <AddToCartButton
              productId={product.id}
              locale={locale}
              outOfStock={product.stock < 1}
              className="mt-8 max-[430px]:sticky max-[430px]:bottom-3 max-[430px]:z-30 max-[430px]:mt-6 md:w-fit"
            />
          </div>
        </div>
      </div>
    </main>
  );
}