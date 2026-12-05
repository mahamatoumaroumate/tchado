import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import type { Prisma } from "@/src/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { liveWhere, promoSelect } from "@/lib/promotion";
import { ProductCard } from "@/components/product-card";
import { SearchBar } from "@/components/search-bar";


type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
};

const PER_PAGE = 12;

const categoryArabic: Record<string, string> = {
  electronique: "الإلكترونيات",
  mode: "الأزياء والملابس",
  maison: "المنزل والمطبخ",
  beaute: "الجمال والعناية",
};

export default function SearchPage({ params, searchParams }: Props) {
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
      <SearchContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({ params, searchParams }: Props) {
  await connection();

  const { locale } = await params;
  const { q: qParam, page: pageParam } = await searchParams;
  const isArabic = locale === "ar";

  const query = (qParam ?? "").trim().slice(0, 80);
  // every word must match somewhere (name, description or category)
  const terms = query.split(/\s+/).filter(Boolean).slice(0, 6);

  const now = new Date();
  const live = liveWhere(now);

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    AND: terms.map((term) => ({
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
        { category: { name: { contains: term, mode: "insensitive" } } },
      ],
    })),
  };

  const hasQuery = terms.length > 0;

  const totalProducts = hasQuery ? await prisma.product.count({ where }) : 0;
  const totalPages = Math.max(1, Math.ceil(totalProducts / PER_PAGE));
  const currentPage = Math.min(Math.max(1, Number(pageParam) || 1), totalPages);

  const products = hasQuery
    ? await prisma.product.findMany({
        where,
        include: {
          category: { select: { name: true, slug: true } },
          promotions: { where: live, select: promoSelect },
        },
        orderBy: { createdAt: "desc" },
        skip: (currentPage - 1) * PER_PAGE,
        take: PER_PAGE,
      })
    : [];

  const user = await getCurrentUser();
  const favoriteRows =
    user && products.length
      ? await prisma.favorite.findMany({
          where: { userId: user.id, productId: { in: products.map((p) => p.id) } },
          select: { productId: true },
        })
      : [];
  const favoriteIds = new Set(favoriteRows.map((f) => f.productId));

  const content = isArabic
    ? {
        title: "نتائج البحث",
        placeholder: "ابحث عن المنتجات التي تريدها...",
        button: "بحث",
        resultsFor: "نتائج البحث عن",
        results: "نتيجة",
        prompt: "اكتب كلمة للبحث عن المنتجات.",
        empty: "لم نجد أي منتج مطابق.",
        emptyHint: "جرّب كلمات أخرى أو تصفح جميع المنتجات.",
        browse: "تصفح جميع المنتجات",
        previous: "السابق",
        next: "التالي",
        new: "جديد",
        page: "الصفحة",
        of: "من",
      }
    : {
        title: "Résultats de recherche",
        placeholder: "Rechercher un produit, une marque...",
        button: "Rechercher",
        resultsFor: "Résultats pour",
        results: "résultat(s)",
        prompt: "Saisissez un mot pour rechercher des produits.",
        empty: "Aucun produit ne correspond à votre recherche.",
        emptyHint: "Essayez d'autres mots ou parcourez tous les produits.",
        browse: "Voir tous les produits",
        previous: "Précédent",
        next: "Suivant",
        new: "Nouveau",
        page: "Page",
        of: "sur",
      };

  const pageUrl = (page: number) =>
    `/${locale}/search?${new URLSearchParams({ q: query, page: String(page) })}`;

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

        <h1 className="text-3xl font-black tracking-tight text-[#123B46] sm:text-4xl">
          {content.title}
        </h1>

        <SearchBar
          locale={locale}
          defaultValue={query}
          placeholder={content.placeholder}
          buttonLabel={content.button}
          className="mt-5 max-w-2xl"
        />

        {hasQuery && (
          <p className="mt-5 text-sm text-gray-500">
            {content.resultsFor}{" "}
            <span className="font-bold text-[#123B46]">“{query}”</span> ·{" "}
            {totalProducts} {content.results}
          </p>
        )}

        <div className="mt-6">
          {!hasQuery ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
              <SearchX size={55} strokeWidth={1} className="mb-5 text-gray-300" />
              <p className="font-semibold text-gray-600">{content.prompt}</p>
            </div>
          ) : products.length === 0 ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
              <SearchX size={55} strokeWidth={1} className="mb-5 text-gray-300" />
              <h2 className="text-lg font-bold text-[#123B46]">{content.empty}</h2>
              <p className="mt-2 text-sm text-gray-500">{content.emptyHint}</p>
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
        </div>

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
    </main>
  );
}