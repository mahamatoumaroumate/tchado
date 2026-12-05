import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Tag,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { ProductCard } from "@/components/product-card";
import { liveWhere, promoSelect } from "@/lib/promotion";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    page?: string;
  }>;
};

const PRODUCTS_PER_PAGE = 8;

const categoryArabic: Record<string, string> = {
  electronique: "الإلكترونيات",
  mode: "الأزياء والملابس",
  maison: "المنزل والمطبخ",
  beaute: "الجمال والعناية",
};

export default function ProductsPage({ params, searchParams }: Props) {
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
      <ProductsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductsContent({ params, searchParams }: Props) {
  await connection();

  const { locale } = await params;
  const { page: pageParam } = await searchParams;

  const isArabic = locale === "ar";
  const requestedPage = Math.max(1, Number(pageParam) || 1);

  // Promotions that are live right now
  const now = new Date();
  const live = liveWhere(now);
  const livePromoCount = await prisma.promotion.count({ where: live });

  // Fetch all active categories
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: {
        select: {
          products: {
            where: { status: "ACTIVE" },
          },
        },
      },
    },
  });

  // Count all active products
  const totalProducts = await prisma.product.count({
    where: { status: "ACTIVE" },
  });

  const totalPages = Math.ceil(totalProducts / PRODUCTS_PER_PAGE);

  // Prevent requesting pages outside the available range
  const currentPage = Math.min(requestedPage, Math.max(1, totalPages));

  const skip = (currentPage - 1) * PRODUCTS_PER_PAGE;

  // Fetch only 8 products per page (with their live promotions)
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    include: {
      category: { select: { name: true, slug: true } },
      promotions: { where: live, select: promoSelect },
    },
    orderBy: { createdAt: "desc" },
    skip,
    take: PRODUCTS_PER_PAGE,
  });

  // Get current user and their favorites
  const user = await getCurrentUser();

  const favoriteRows = user
    ? await prisma.favorite.findMany({
        where: {
          userId: user.id,
          productId: { in: products.map((product) => product.id) },
        },
        select: { productId: true },
      })
    : [];

  const favoriteIds = new Set(
    favoriteRows.map((favorite) => favorite.productId)
  );

  // Translations
  const content = isArabic
    ? {
        promotions: "العروض",
        title: "جميع المنتجات",
        subtitle: "اكتشف منتجات متنوعة من البائعين المحليين في تشاد.",
        categories: "الفئات",
        allCategories: "جميع المنتجات",
        products: "منتج",
        previous: "السابق",
        next: "التالي",
        empty: "لا توجد منتجات متاحة حالياً.",
        new: "جديد",
        page: "الصفحة",
        of: "من",
        noCategories: "لا توجد فئات متاحة.",
      }
    : {
        promotions: "Promotions",
        title: "Tous les produits",
        subtitle:
          "Découvrez tous les produits proposés par les vendeurs locaux au Tchad.",
        categories: "Catégories",
        allCategories: "Toutes les catégories",
        products: "produits",
        previous: "Précédent",
        next: "Suivant",
        empty: "Aucun produit disponible pour le moment.",
        new: "Nouveau",
        page: "Page",
        of: "sur",
        noCategories: "Aucune catégorie disponible.",
      };

  const getCategoryName = (category: { name: string; slug: string }) =>
    isArabic ? categoryArabic[category.slug] ?? category.name : category.name;

  // Pagination URL helper
  const getPageUrl = (page: number) => `/${locale}/products?page=${page}`;

  return (
    <main className="min-h-screen bg-[#F8F8F5]">
      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        {/* Page heading */}
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-sm text-gray-400">
            <Link href={`/${locale}`} className="hover:text-[#123B46]">
              TCHADO
            </Link>
            <span>/</span>
            <span className="text-[#123B46]">{content.title}</span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-[#123B46] sm:text-4xl">
            {content.title}
          </h1>

          <p className="mt-2 text-sm text-gray-500 sm:text-base">
            {content.subtitle}
          </p>
        </div>

        {/* Sidebar + Products */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
          {/* Categories sidebar */}
          <aside className="h-fit rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-3 lg:sticky lg:top-28">
            <h2 className="mb-5 text-lg font-black text-[#123B46] max-[430px]:mb-3 max-[430px]:text-base">
              {content.categories}
            </h2>

            <nav className="max-h-[65vh] space-y-1 overflow-y-auto pe-2 max-[430px]:flex max-[430px]:max-h-none max-[430px]:gap-2 max-[430px]:space-y-0 max-[430px]:overflow-x-auto max-[430px]:overflow-y-visible max-[430px]:pb-2 max-[430px]:pe-0 max-[430px]:[scrollbar-width:none] max-[430px]:[&::-webkit-scrollbar]:hidden">
              {/* Promotions (only when at least one is live) */}
              {livePromoCount > 0 && (
                <Link
                  href={`/${locale}/promotions`}
                  className="mb-2 flex items-center justify-between rounded-xl bg-[#E85D3F] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#d24f33] max-[430px]:shrink-0 max-[430px]:items-center max-[430px]:gap-2 max-[430px]:whitespace-nowrap max-[430px]:rounded-full max-[430px]:border max-[430px]:border-gray-200 max-[430px]:px-4 max-[430px]:py-2 max-[430px]:text-[13px] max-[430px]:mb-0 max-[430px]:border-[#E85D3F]"
                >
                  <span className="flex items-center gap-2">
                    <Tag size={16} />
                    {content.promotions}
                  </span>
                  <span className="text-xs">{livePromoCount}</span>
                </Link>
              )}

              {/* All categories */}
              <Link
                href={`/${locale}/products`}
                className="flex items-center justify-between rounded-xl bg-[#F6F2E9] px-3 py-3 text-sm font-bold text-[#123B46] transition hover:bg-[#E9A83A]/20 max-[430px]:shrink-0 max-[430px]:items-center max-[430px]:gap-2 max-[430px]:whitespace-nowrap max-[430px]:rounded-full max-[430px]:border max-[430px]:border-gray-200 max-[430px]:px-4 max-[430px]:py-2 max-[430px]:text-[13px] max-[430px]:border-[#E9A83A]/40"
              >
                <span>{content.allCategories}</span>
                <span className="text-xs text-gray-500">{totalProducts}</span>
              </Link>

              {categories.length > 0 ? (
                categories.map((category) => (
                  <Link
                    key={category.id}
                    href={`/${locale}/categories/${category.slug}`}
                    className="flex items-center justify-between gap-2 rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 hover:text-[#123B46] max-[430px]:shrink-0 max-[430px]:items-center max-[430px]:gap-2 max-[430px]:whitespace-nowrap max-[430px]:rounded-full max-[430px]:border max-[430px]:border-gray-200 max-[430px]:px-4 max-[430px]:py-2 max-[430px]:text-[13px]"
                  >
                    <span className="min-w-0 truncate">
                      {getCategoryName(category)}
                    </span>

                    <span className="shrink-0 text-xs text-gray-400">
                      {category._count.products}
                    </span>
                  </Link>
                ))
              ) : (
                <p className="py-4 text-sm text-gray-400">
                  {content.noCategories}
                </p>
              )}
            </nav>
          </aside>

          {/* Products section */}
          <section className="min-w-0">
            {/* Products toolbar */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4">
              <div>
                <h2 className="font-bold text-[#123B46]">{content.title}</h2>

                <p className="mt-1 text-xs text-gray-400">
                  {totalProducts} {content.products}
                </p>
              </div>

              <div className="rounded-lg bg-[#F6F2E9] px-3 py-2 text-xs font-bold text-[#123B46]">
                {content.page} {currentPage} {content.of} {totalPages || 1}
              </div>
            </div>

            {/* Products grid */}
            {products.length === 0 ? (
              <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
                <PackageSearch
                  size={55}
                  strokeWidth={1}
                  className="mb-5 text-gray-300"
                />

                <h3 className="text-lg font-bold text-[#123B46]">
                  {content.empty}
                </h3>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    locale={locale}
                    categoryLabel={getCategoryName(product.category)}
                    badgeLabel={content.new}
                    isFavorited={favoriteIds.has(product.id)}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-12 flex flex-wrap items-center justify-center gap-2 max-[430px]:mt-8 max-[430px]:gap-1.5">
                {/* Previous */}
                {currentPage > 1 ? (
                  <Link
                    href={getPageUrl(currentPage - 1)}
                    aria-label={content.previous}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#123B46] transition hover:bg-[#123B46] hover:text-white max-[430px]:h-10 max-[430px]:w-10 max-[430px]:justify-center max-[430px]:gap-0 max-[430px]:p-0"
                  >
                    <ChevronLeft size={17} />
                    <span className="max-[430px]:hidden">{content.previous}</span>
                  </Link>
                ) : (
                  <span className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-300 max-[430px]:h-10 max-[430px]:w-10 max-[430px]:justify-center max-[430px]:gap-0 max-[430px]:p-0">
                    <ChevronLeft size={17} />
                    <span className="max-[430px]:hidden">{content.previous}</span>
                  </span>
                )}

                {/* Page numbers */}
                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1
                  )
                  .map((page, index, array) => (
                    <div key={page} className="flex items-center gap-2 max-[430px]:gap-1">
                      {index > 0 && page - array[index - 1] > 1 && (
                        <span className="px-1 text-gray-400">...</span>
                      )}

                      <Link
                        href={getPageUrl(page)}
                        aria-current={currentPage === page ? "page" : undefined}
                        className={`flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition max-[430px]:h-10 max-[430px]:min-w-10 max-[430px]:px-2 ${
                          currentPage === page
                            ? "bg-[#123B46] text-white shadow-md"
                            : "border border-gray-200 bg-white text-[#123B46] hover:bg-[#F6F2E9]"
                        }`}
                      >
                        {page}
                      </Link>
                    </div>
                  ))}

                {/* Next */}
                {currentPage < totalPages ? (
                  <Link
                    href={getPageUrl(currentPage + 1)}
                    aria-label={content.next}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#123B46] transition hover:bg-[#123B46] hover:text-white max-[430px]:h-10 max-[430px]:w-10 max-[430px]:justify-center max-[430px]:gap-0 max-[430px]:p-0"
                  >
                    <span className="max-[430px]:hidden">{content.next}</span>
                    <ChevronRight size={17} />
                  </Link>
                ) : (
                  <span className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-300 max-[430px]:h-10 max-[430px]:w-10 max-[430px]:justify-center max-[430px]:gap-0 max-[430px]:p-0">
                    <span className="max-[430px]:hidden">{content.next}</span>
                    <ChevronRight size={17} />
                  </span>
                )}
              </div>
            )}

            {/* Pagination information */}
            {totalProducts > 0 && (
              <p className="mt-5 text-center text-xs text-gray-400">
                {isArabic
                  ? `عرض ${skip + 1} إلى ${skip + products.length} من ${totalProducts} منتج`
                  : `Affichage de ${skip + 1} à ${
                      skip + products.length
                    } sur ${totalProducts} produits`}
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-16 bg-[#123B46] px-4 py-10 text-center text-white">
        <h2 className="text-2xl font-black">
          TCHADO<span className="text-[#E9A83A]">.</span>
        </h2>

        <p className="mt-3 text-sm text-white/60">
          {isArabic ? "سوق كل التشاديين." : "Le marché de tous les Tchadiens."}
        </p>

        <p className="mt-5 text-xs text-white/40">
          © {now.getFullYear()} TCHADO. Tous droits réservés.
        </p>
      </footer>
    </main>
  );
}