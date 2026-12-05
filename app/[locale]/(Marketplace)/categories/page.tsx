
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  ArrowRight,
  ArrowLeft,
  Smartphone,
  Laptop,
  Shirt,
  House,
  Sparkles,
  Utensils,
  Baby,
  Dumbbell,
  Car,
  Sprout,
  BookOpen,
  LayoutGrid,
  Package,
} from "lucide-react";

import { prisma } from "@/lib/prisma";

// ---------------------------------------------
// Category icons
// ---------------------------------------------

const categoryIcons: Record<string, React.ElementType> = {
  electronique: Smartphone,
  telephones: Smartphone,
  informatique: Laptop,
  mode: Shirt,
  maison: House,
  beaute: Sparkles,
  alimentation: Utensils,
  "bebe-enfant": Baby,
  "sport-loisirs": Dumbbell,
  automobile: Car,
  agriculture: Sprout,
  "livres-fournitures": BookOpen,
};

// ---------------------------------------------
// Translations
// ---------------------------------------------

const translations = {
  fr: {
    eyebrow: "Explorez TCHADO",
    title: "Toutes les catégories",
    subtitle:
      "Découvrez une large sélection de produits pour répondre à tous vos besoins.",
    searchTitle: "Trouvez ce que vous cherchez",
    searchDescription:
      "Parcourez nos catégories et découvrez les produits disponibles sur TCHADO.",
    categories: "catégories",
    products: "produits",
    explore: "Explorer",
    viewAll: "Voir tous les produits",
    emptyTitle: "Aucune catégorie disponible",
    emptyDescription:
      "Nos catégories seront bientôt disponibles. Revenez nous voir !",
    featured: "Explorez nos univers",
    loading: "Chargement des catégories...",
  },
  ar: {
    eyebrow: "اكتشف تشادو",
    title: "جميع الفئات",
    subtitle:
      "اكتشف مجموعة متنوعة من المنتجات لتلبية جميع احتياجاتك.",
    searchTitle: "اعثر على ما تبحث عنه",
    searchDescription:
      "تصفح الفئات واكتشف المنتجات المتوفرة على تشادو.",
    categories: "فئة",
    products: "منتج",
    explore: "اكتشف",
    viewAll: "عرض جميع المنتجات",
    emptyTitle: "لا توجد فئات متاحة",
    emptyDescription:
      "ستتوفر الفئات قريباً. يرجى زيارتنا مرة أخرى!",
    featured: "اكتشف أقسامنا",
    loading: "جارٍ تحميل الفئات...",
  },
};

// ---------------------------------------------
// Arabic category names
// ---------------------------------------------

const arabicCategoryNames: Record<string, string> = {
  electronique: "الإلكترونيات",
  telephones: "الهواتف والإكسسوارات",
  informatique: "الحواسيب والمعلوماتية",
  mode: "الأزياء والملابس",
  maison: "المنزل والمطبخ",
  beaute: "الجمال والعناية",
  alimentation: "الأغذية والمشروبات",
  "bebe-enfant": "الأطفال والرضع",
  "sport-loisirs": "الرياضة والترفيه",
  automobile: "السيارات والدراجات",
  agriculture: "الزراعة والحدائق",
  "livres-fournitures": "الكتب واللوازم",
};

// ---------------------------------------------
// Loading fallback
// ---------------------------------------------

function CategoriesLoading({ locale }: { locale: string }) {
  const isArabic = locale === "ar";

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-[#F8F8F5]"
    >
      <section className="bg-[#123B46] px-4 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="h-10 w-64 animate-pulse rounded-lg bg-white/10" />
          <div className="mt-5 h-5 max-w-xl animate-pulse rounded bg-white/10" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 h-8 w-64 animate-pulse rounded bg-gray-200" />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="min-h-[190px] animate-pulse rounded-2xl border border-gray-100 bg-white p-5"
            >
              <div className="h-14 w-14 rounded-2xl bg-gray-100" />
              <div className="mt-7 h-5 w-3/4 rounded bg-gray-100" />
              <div className="mt-3 h-3 w-1/2 rounded bg-gray-100" />
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-sm text-gray-500">
          {isArabic
            ? translations.ar.loading
            : translations.fr.loading}
        </p>
      </section>
    </main>
  );
}

// ---------------------------------------------
// Main page
// ---------------------------------------------

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <Suspense fallback={<CategoriesLoading locale={locale} />}>
      <CategoriesContent locale={locale} />
    </Suspense>
  );
}

// ---------------------------------------------
// Categories content (dynamic database access)
// ---------------------------------------------

async function CategoriesContent({
  locale,
}: {
  locale: string;
}) {
  await connection();

  const isArabic = locale === "ar";
  const t = translations[isArabic ? "ar" : "fr"];

  // Fetch active categories and their active product counts
  const categories = await prisma.category.findMany({
    where: {
      isActive: true,
    },
    orderBy: [
      { sortOrder: "asc" },
      { name: "asc" },
    ],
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

  // Calculate total active products across categories
  const totalProducts = categories.reduce(
    (total, category) => total + category._count.products,
    0
  );

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="min-h-screen bg-[#F8F8F5]"
    >
      {/* ---------------------------------- */}
      {/* Hero section */}
      {/* ---------------------------------- */}

      <section className="relative overflow-hidden bg-[#123B46]">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#E9A83A]/10 blur-3xl" />

        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-white/5 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-[#E9A83A]">
              <LayoutGrid size={16} />
              {t.eyebrow}
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {t.title}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-8 text-white/70 sm:text-lg">
              {t.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-white/70">
              <div className="flex items-center gap-2">
                <LayoutGrid
                  size={18}
                  className="text-[#E9A83A]"
                />

                <span>
                  <strong className="text-white">
                    {categories.length}
                  </strong>{" "}
                  {t.categories}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Package
                  size={18}
                  className="text-[#E9A83A]"
                />

                <span>
                  <strong className="text-white">
                    {totalProducts}
                  </strong>{" "}
                  {t.products}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------- */}
      {/* Categories section */}
      {/* ---------------------------------- */}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#E85D3F]">
              {t.featured}
            </p>

            <h2 className="text-2xl font-bold text-[#123B46] sm:text-3xl">
              {t.searchTitle}
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
              {t.searchDescription}
            </p>
          </div>

          <Link
            href={`/${locale}/products`}
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-[#123B46] transition hover:border-[#E9A83A] hover:bg-[#FFF9ED]"
          >
            {t.viewAll}

            {isArabic ? (
              <ArrowLeft size={16} />
            ) : (
              <ArrowRight size={16} />
            )}
          </Link>
        </div>

        {/* Empty state */}
        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <LayoutGrid size={28} />
            </div>

            <h3 className="mt-5 text-xl font-bold text-[#123B46]">
              {t.emptyTitle}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {t.emptyDescription}
            </p>
          </div>
        ) : (
          /* Categories grid */
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {categories.map((category) => {
              const Icon =
                categoryIcons[category.slug] || Package;

              const categoryName = isArabic
                ? arabicCategoryNames[category.slug] ||
                  category.name
                : category.name;

              return (
                <Link
                  key={category.id}
                  href={`/${locale}/categories/${category.slug}`}
                  className="group relative flex min-h-[190px] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#E9A83A]/60 hover:shadow-lg sm:min-h-[215px] sm:p-6"
                >
                  {/* Decorative background */}
                  <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#E9A83A]/5 transition duration-300 group-hover:scale-150" />

                  {/* Icon and product count */}
                  <div className="relative flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#123B46]/5 text-[#123B46] transition duration-300 group-hover:bg-[#123B46] group-hover:text-white">
                      <Icon size={26} strokeWidth={1.8} />
                    </div>

                    <span className="text-xs font-medium text-gray-400">
                      {String(
                        category._count.products
                      ).padStart(2, "0")}
                    </span>
                  </div>

                  {/* Category details */}
                  <div className="relative mt-6">
                    <h3 className="line-clamp-2 text-base font-bold text-[#123B46] transition group-hover:text-[#E85D3F] sm:text-lg">
                      {categoryName}
                    </h3>

                    <p className="mt-2 text-xs text-gray-500">
                      {category._count.products} {t.products}
                    </p>
                  </div>

                  {/* Explore link */}
                  <div className="relative mt-auto flex items-center justify-between pt-5">
                    <span className="text-sm font-semibold text-[#123B46]">
                      {t.explore}
                    </span>

                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8F8F5] text-[#123B46] transition group-hover:bg-[#E9A83A]">
                      {isArabic ? (
                        <ArrowLeft size={16} />
                      ) : (
                        <ArrowRight size={16} />
                      )}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
