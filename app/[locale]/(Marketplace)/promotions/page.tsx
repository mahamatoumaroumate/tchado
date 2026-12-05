import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ChevronLeft, ChevronRight, PackageSearch, Tag } from "lucide-react";
import { PromoCountdown } from "@/components/promo-countdown";
import type { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { liveWhere, promoSelect } from "@/lib/promotion";
import { promoLabel } from "@/lib/pricing";
import { ProductCard } from "@/components/product-card";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ promo?: string; page?: string }>;
};

const PER_PAGE = 12;
const TWO_HOURS = 2 * 60 * 60 * 1000;

const categoryArabic: Record<string, string> = {
  electronique: "الإلكترونيات",
  mode: "الأزياء والملابس",
  maison: "المنزل والمطبخ",
  beaute: "الجمال والعناية",
};

export default function PromotionsPage({ params, searchParams }: Props) {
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
      <PromotionsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PromotionsContent({ params, searchParams }: Props) {
  await connection();

  const { locale } = await params;
  const { promo: promoParam, page: pageParam } = await searchParams;
  const isArabic = locale === "ar";

  const now = new Date();
  const live = liveWhere(now);

  const promotions = await prisma.promotion.findMany({
    where: live,
    orderBy: { endsAt: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      endsAt: true,
      discountType: true,
      discountValue: true,
    },
  });

  // Only accept ?promo= if that promotion is really live
  const activePromo = promotions.find((p) => p.id === promoParam) ?? null;

  // Promotions ending within the next 2 hours (shown with a live countdown)
  const endingSoon = promotions.filter(
    (p) => p.endsAt.getTime() - now.getTime() <= TWO_HOURS
  );

  const productWhere: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    promotions: { some: activePromo ? { ...live, id: activePromo.id } : live },
  };

  const totalProducts = await prisma.product.count({ where: productWhere });
  const totalPages = Math.max(1, Math.ceil(totalProducts / PER_PAGE));
  const currentPage = Math.min(Math.max(1, Number(pageParam) || 1), totalPages);

  const products = await prisma.product.findMany({
    where: productWhere,
    include: {
      category: { select: { name: true, slug: true } },
      promotions: { where: live, select: promoSelect },
    },
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * PER_PAGE,
    take: PER_PAGE,
  });

  const user = await getCurrentUser();
  const favoriteRows = user
    ? await prisma.favorite.findMany({
        where: { userId: user.id, productId: { in: products.map((p) => p.id) } },
        select: { productId: true },
      })
    : [];
  const favoriteIds = new Set(favoriteRows.map((f) => f.productId));

  const content = isArabic
    ? {
        title: "العروض",
        subtitle: "منتجات بأسعار مخفضة لفترة محدودة.",
        all: "جميع العروض",
        until: "ينتهي في",
        empty: "لا توجد عروض متاحة حالياً.",
        browse: "تصفح جميع المنتجات",
        previous: "السابق",
        next: "التالي",
        new: "جديد",
        page: "الصفحة",
        of: "من",
        cart: "السلة",
      }
    : {
        title: "Promotions",
        subtitle: "Des produits à prix réduit pour une durée limitée.",
        all: "Toutes les promotions",
        until: "Jusqu'au",
        empty: "Aucune promotion en cours pour le moment.",
        browse: "Voir tous les produits",
        previous: "Précédent",
        next: "Suivant",
        new: "Nouveau",
        page: "Page",
        of: "sur",
        cart: "Panier",
      };

  const dateFmt = new Intl.DateTimeFormat(isArabic ? "ar-TD" : "fr-FR", {
    dateStyle: "long",
  });

  const pageUrl = (page: number) => {
    const sp = new URLSearchParams();
    if (activePromo) sp.set("promo", activePromo.id);
    sp.set("page", String(page));
    return `/${locale}/promotions?${sp.toString()}`;
  };

  return (
    <main className="min-h-screen bg-[#F8F8F5]">
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        <div className="mb-3 flex items-center gap-2 text-sm text-gray-400">
          <Link href={`/${locale}`} className="hover:text-[#123B46]">
            TCHADO
          </Link>
          <span>/</span>
          <span className="text-[#123B46]">{content.title}</span>
        </div>

        {/* Heading: generic, or the selected promotion */}
        {activePromo ? (
          <div className="mb-6 rounded-3xl bg-gradient-to-br from-[#E85D3F] to-[#E9A83A] p-8 text-white">
            <p className="text-4xl font-black">{promoLabel(activePromo, locale)}</p>
            <h1 className="mt-2 text-2xl font-black">{activePromo.name}</h1>
            {activePromo.description && (
              <p className="mt-1 text-sm text-white/90">{activePromo.description}</p>
            )}
            <p className="mt-4 text-xs font-semibold text-white/85">
              {content.until} {dateFmt.format(activePromo.endsAt)}
            </p>
            {/* Countdown: only visible during the last 2 hours */}
            <PromoCountdown
              endsAt={activePromo.endsAt.toISOString()}
              locale={locale}
              className="mt-3"
            />
          </div>
        ) : (
          <div className="mb-6">
            <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight text-[#123B46] sm:text-4xl">
              <Tag className="text-[#E85D3F]" />
              {content.title}
            </h1>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">{content.subtitle}</p>
          </div>
        )}

        {/* Ending soon (last 2 hours) with live countdown */}
        {!activePromo &&
          endingSoon.map((p) => (
            <Link
              key={p.id}
              href={`/${locale}/promotions?promo=${p.id}`}
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#E85D3F] p-4 text-white"
            >
              <span className="font-black">
                {p.name} · {promoLabel(p, locale)}
              </span>
              <PromoCountdown endsAt={p.endsAt.toISOString()} locale={locale} />
            </Link>
          ))}

        {/* Promotion filter chips */}
        {promotions.length > 1 && (
          <div className="mb-8 flex flex-wrap gap-2">
            <Link
              href={`/${locale}/promotions`}
              className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                !activePromo
                  ? "border-[#123B46] bg-[#123B46] text-white"
                  : "border-gray-200 bg-white text-[#123B46] hover:bg-[#F6F2E9]"
              }`}
            >
              {content.all}
            </Link>
            {promotions.map((p) => (
              <Link
                key={p.id}
                href={`/${locale}/promotions?promo=${p.id}`}
                className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                  activePromo?.id === p.id
                    ? "border-[#E85D3F] bg-[#E85D3F] text-white"
                    : "border-gray-200 bg-white text-[#123B46] hover:bg-[#F6F2E9]"
                }`}
              >
                {p.name} · {promoLabel(p, locale)}
              </Link>
            ))}
          </div>
        )}

        {products.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <PackageSearch size={55} strokeWidth={1} className="mb-5 text-gray-300" />
            <h2 className="text-lg font-bold text-[#123B46]">{content.empty}</h2>
            <Link
              href={`/${locale}/products`}
              className="mt-5 rounded-xl bg-[#123B46] px-5 py-3 text-sm font-bold text-white hover:bg-[#1B5361]"
            >
              {content.browse}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                locale={locale}
                categoryLabel={
                  isArabic
                    ? categoryArabic[product.category.slug] ?? product.category.name
                    : product.category.name
                }
                badgeLabel={content.new}
                isFavorited={favoriteIds.has(product.id)}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-3 text-sm font-bold">
            {currentPage > 1 ? (
              <Link
                href={pageUrl(currentPage - 1)}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-[#123B46] hover:bg-[#123B46] hover:text-white"
              >
                <ChevronLeft size={17} className="rtl:rotate-180" />
                {content.previous}
              </Link>
            ) : (
              <span className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-gray-300">
                <ChevronLeft size={17} className="rtl:rotate-180" />
                {content.previous}
              </span>
            )}

            <span className="rounded-lg bg-[#F6F2E9] px-3 py-2 text-xs text-[#123B46]">
              {content.page} {currentPage} {content.of} {totalPages}
            </span>

            {currentPage < totalPages ? (
              <Link
                href={pageUrl(currentPage + 1)}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-[#123B46] hover:bg-[#123B46] hover:text-white"
              >
                {content.next}
                <ChevronRight size={17} className="rtl:rotate-180" />
              </Link>
            ) : (
              <span className="flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-gray-300">
                {content.next}
                <ChevronRight size={17} className="rtl:rotate-180" />
              </span>
            )}
          </div>
        )}
      </div>

      <footer className="mt-16 bg-[#123B46] px-4 py-10 text-center text-white">
        <h2 className="text-2xl font-black">
          TCHADO<span className="text-[#E9A83A]">.</span>
        </h2>
        <p className="mt-3 text-sm text-white/60">
          {isArabic ? "سوق كل التشاديين." : "Le marché de tous les Tchadiens."}
        </p>
      </footer>
    </main>
  );
}