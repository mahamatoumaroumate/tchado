
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";

import {
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { FavoriteButton } from "@/components/favorite-button";

type Props = {
  params: Promise<{
    locale: string;
    slug: string;
  }>;
  searchParams: Promise<{
    page?: string;
  }>;
};

const PRODUCTS_PER_PAGE = 8;

const formatPrice = (price: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-TD" : "fr-FR", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(price);

const categoryArabic: Record<string, string> = {
  electronique: "الإلكترونيات",
  telephones: "الهواتف والإكسسوارات",
  informatique: "الحواسيب والإعلام الآلي",
  mode: "الأزياء والملابس",
  maison: "المنزل والمطبخ",
  beaute: "الجمال والعناية",
  alimentation: "الأغذية والمشروبات",
  "bebe-enfant": "الأطفال والرضع",
  "sport-loisirs": "الرياضة والترفيه",
  automobile: "السيارات والدراجات",
  agriculture: "الزراعة والحدائق",
  "livres-fournitures": "الكتب واللوازم المدرسية",
};

export default function CategoryPage({
  params,
  searchParams,
}: Props) {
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
      <CategoryContent
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}

async function CategoryContent({
  params,
  searchParams,
}: Props) {
  await connection();

  const { locale, slug } = await params;
  const { page: pageParam } = await searchParams;

  const isArabic = locale === "ar";

  // Validate page number
  const parsedPage = Number(pageParam);

  const requestedPage =
    Number.isInteger(parsedPage) && parsedPage > 0
      ? parsedPage
      : 1;

  // Fetch selected category
  const category = await prisma.category.findFirst({
    where: {
      slug,
      isActive: true,
    },
    include: {
      _count: {
        select: {
          products: {
            where: {
              status: "ACTIVE",
            },
          },
        },
      },
    },
  });

  if (!category) {
    notFound();
  }

  // Fetch all active categories for the sidebar
  const categories = await prisma.category.findMany({
    where: {
      isActive: true,
    },
    orderBy: {
      sortOrder: "asc",
    },
    include: {
      _count: {
        select: {
          products: {
            where: {
              status: "ACTIVE",
            },
          },
        },
      },
    },
  });

  // Count products belonging to selected category
  const totalProducts = category._count.products;

  const totalPages = Math.ceil(
    totalProducts / PRODUCTS_PER_PAGE
  );

  const currentPage = Math.min(
    requestedPage,
    Math.max(1, totalPages)
  );

  const skip = (currentPage - 1) * PRODUCTS_PER_PAGE;

  // Fetch 8 active products from this category
  const products = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      categoryId: category.id,
    },
    include: {
      category: {
        select: {
          name: true,
          slug: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: PRODUCTS_PER_PAGE,
  });

  // Current user and favorites
  const user = await getCurrentUser();

  const favoriteRows = user
    ? await prisma.favorite.findMany({
        where: {
          userId: user.id,
          productId: {
            in: products.map((product) => product.id),
          },
        },
        select: {
          productId: true,
        },
      })
    : [];

  const favoriteIds = new Set(
    favoriteRows.map((favorite) => favorite.productId)
  );

  // Translations
  const content = isArabic
    ? {
        home: "الرئيسية",
        title: "المنتجات",
        subtitle: "اكتشف منتجات هذه الفئة من البائعين المحليين في تشاد.",
        categories: "جميع الفئات",
        allProducts: "جميع المنتجات",
        products: "منتج",
        previous: "السابق",
        next: "التالي",
        empty: "لا توجد منتجات في هذه الفئة حالياً.",
        new: "جديد",
        page: "الصفحة",
        of: "من",
      }
    : {
        home: "Accueil",
        title: "Produits",
        subtitle:
          "Découvrez les produits de cette catégorie proposés par les vendeurs locaux au Tchad.",
        categories: "Toutes les catégories",
        allProducts: "Tous les produits",
        products: "produits",
        previous: "Précédent",
        next: "Suivant",
        empty: "Aucun produit disponible dans cette catégorie.",
        new: "Nouveau",
        page: "Page",
        of: "sur",
      };

  const categoryName = isArabic
    ? categoryArabic[category.slug] ?? category.name
    : category.name;

  const getCategoryName = (item: {
    name: string;
    slug: string;
  }) =>
    isArabic
      ? categoryArabic[item.slug] ?? item.name
      : item.name;

  const getPageUrl = (page: number) =>
    `/${locale}/categories/${category.slug}?page=${page}`;

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-[#F8F8F5]"
    >

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">

        {/* Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-gray-400">

          <Link
            href={`/${locale}`}
            className="hover:text-[#123B46]"
          >
            {content.home}
          </Link>

          <span>/</span>

          <Link
            href={`/${locale}/categories`}
            className="hover:text-[#123B46]"
          >
            {content.categories}
          </Link>

          <span>/</span>

          <span className="font-semibold text-[#123B46]">
            {categoryName}
          </span>

        </div>

        {/* Category heading */}
        <div className="mb-8 rounded-2xl bg-[#123B46] px-6 py-10 text-white sm:px-10">

          <span className="mb-3 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#E9A83A]">
            TCHADO MARKETPLACE
          </span>

          <h1 className="text-3xl font-black sm:text-4xl">
            {categoryName}
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-white/70">
            {category.description ||
              content.subtitle}
          </p>

          <p className="mt-5 text-sm font-semibold text-[#E9A83A]">
            {totalProducts} {content.products}
          </p>

        </div>

        {/* Sidebar + Products */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">

          {/* Categories sidebar */}
          <aside className="h-fit rounded-2xl border border-gray-100 bg-white p-5 lg:sticky lg:top-28">

            <h2 className="mb-5 text-lg font-black text-[#123B46]">
              {content.categories}
            </h2>

            <nav className="max-h-[65vh] space-y-1 overflow-y-auto pe-2">

              <Link
                href={`/${locale}/products`}
                className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
              >
                <span>{content.allProducts}</span>
              </Link>

              {categories.map((item) => {
                const isSelected = item.slug === category.slug;

                return (
                  <Link
                    key={item.id}
                    href={`/${locale}/categories/${item.slug}`}
                    aria-current={
                      isSelected ? "page" : undefined
                    }
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-3 text-sm transition ${
                      isSelected
                        ? "bg-[#F6F2E9] font-bold text-[#123B46]"
                        : "font-medium text-gray-600 hover:bg-gray-50 hover:text-[#123B46]"
                    }`}
                  >

                    <span className="min-w-0 truncate">
                      {getCategoryName(item)}
                    </span>

                    <span className="shrink-0 text-xs text-gray-400">
                      {item._count.products}
                    </span>

                  </Link>
                );
              })}

            </nav>
          </aside>

          {/* Products */}
          <section className="min-w-0">

            {/* Toolbar */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4">

              <div>
                <h2 className="font-bold text-[#123B46]">
                  {categoryName}
                </h2>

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

                <Link
                  href={`/${locale}/products`}
                  className="mt-5 rounded-xl bg-[#123B46] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1B5361]"
                >
                  {content.allProducts}
                </Link>

              </div>

            ) : (

              <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">

                {products.map((product, index) => (

                  <article
                    key={product.id}
                    className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >

                    {/* Favorite */}
                    <FavoriteButton
                      productId={product.id}
                      initialFavorited={favoriteIds.has(product.id)}
                      locale={locale}
                    />

                    <Link
                      href={`/${locale}/products/${product.id}`}
                      className="block"
                    >

                      {/* Image */}
                      <div
                        className={`relative flex aspect-square items-center justify-center overflow-hidden ${
                          index % 2 === 0
                            ? "bg-[#F6F2E9]"
                            : "bg-[#EDF3F2]"
                        }`}
                      >

                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <ShoppingBag
                            size={65}
                            strokeWidth={1}
                            className="text-[#123B46]/35 transition group-hover:scale-110"
                          />
                        )}

                        <span className="absolute start-3 top-3 rounded-full bg-white px-3 py-1 text-[10px] font-bold text-[#123B46] shadow-sm">
                          {content.new}
                        </span>

                      </div>

                      {/* Product details */}
                      <div className="p-4">

                        <p className="mb-2 truncate text-xs font-medium text-gray-400">
                          {getCategoryName(product.category)}
                        </p>

                        <h3 className="line-clamp-2 min-h-10 text-sm font-bold text-[#252B2D] transition group-hover:text-[#E85D3F]">
                          {product.name}
                        </h3>

                        <p className="mt-3 text-lg font-black text-[#123B46]">
                          {formatPrice(
                            Number(product.price),
                            locale
                          )}
                        </p>

                      </div>

                    </Link>

                  </article>

                ))}

              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (

              <div className="mt-12 flex flex-wrap items-center justify-center gap-2">

                {/* Previous */}
                {currentPage > 1 ? (
                  <Link
                    href={getPageUrl(currentPage - 1)}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#123B46] transition hover:bg-[#123B46] hover:text-white"
                  >
                    <ChevronLeft size={17} />
                    <span>{content.previous}</span>
                  </Link>
                ) : (
                  <span className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-300">
                    <ChevronLeft size={17} />
                    <span>{content.previous}</span>
                  </span>
                )}

                {/* Page numbers */}
                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                )
                  .filter((page) =>
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - currentPage) <= 1
                  )
                  .map((page, index, array) => (

                    <div
                      key={page}
                      className="flex items-center gap-2"
                    >

                      {index > 0 &&
                        page - array[index - 1] > 1 && (
                          <span className="px-1 text-gray-400">
                            ...
                          </span>
                        )}

                      <Link
                        href={getPageUrl(page)}
                        aria-current={
                          currentPage === page ? "page" : undefined
                        }
                        className={`flex h-11 min-w-11 items-center justify-center rounded-xl px-3 text-sm font-bold transition ${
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
                    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#123B46] transition hover:bg-[#123B46] hover:text-white"
                  >
                    <span>{content.next}</span>
                    <ChevronRight size={17} />
                  </Link>
                ) : (
                  <span className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-300">
                    <span>{content.next}</span>
                    <ChevronRight size={17} />
                  </span>
                )}

              </div>
            )}

            {/* Results information */}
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
          {isArabic
            ? "سوق كل التشاديين."
            : "Le marché de tous les Tchadiens."}
        </p>

        <p className="mt-5 text-xs text-white/40">
          © {new Date().getFullYear()} TCHADO. Tous droits réservés.
        </p>

      </footer>

    </main>
  );
}
