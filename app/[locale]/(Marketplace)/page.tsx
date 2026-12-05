import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
// import { FavoriteButton } from "@/components/favorite-button";
import { Tag } from "lucide-react"; // add Tag to your existing lucide import instead
import { ProductCard } from "@/components/product-card";
import { liveWhere, promoSelect } from "@/lib/promotion";
import { promoLabel } from "@/lib/pricing";
import { getCurrentUser } from "@/lib/session";
import {
  ArrowRight,
  Smartphone,
  Shirt,
  House,
  Sparkles,
  ShoppingBag,
  Store,
  Truck,
  ShieldCheck,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { SearchBar } from "@/components/search-bar";

type Props = {
  params: Promise<{ locale: string }>;
};

const categoryIcons = [Smartphone, Shirt, House, Sparkles];

const categoryArabic: Record<string, string> = {
  electronique: "الإلكترونيات",
  mode: "الأزياء والملابس",
  maison: "المنزل والمطبخ",
  beaute: "الجمال والعناية",
};

const formatPrice = (price: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-TD" : "fr-FR", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(price);

/* Cached so Next.js treats the year as a stable value (cacheComponents) */
async function CurrentYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

/* Page entry: renders a fallback instantly, streams the content in */
export default function MarketplaceHome({ params }: Props) {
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
      <MarketplaceHomeContent params={params} />
    </Suspense>
  );
}

async function MarketplaceHomeContent({ params }: Props) {
  const { locale } = await params;

  // Tell Next.js to render the database-dependent content at request time.
  await connection();

  const isArabic = locale === "ar";

  await connection();
const now = new Date();
const live = liveWhere(now);

const [categories, products, promotions] = await Promise.all([
  prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    take: 4,
    include: { _count: { select: { products: true } } },
  }),
  prisma.product.findMany({
    where: { status: "ACTIVE" },
    include: {
      category: { select: { name: true, slug: true } },
      promotions: { where: live, select: promoSelect },
    },
    orderBy: { createdAt: "desc" },
    take: 8,
  }),
  prisma.promotion.findMany({
    where: live,
    orderBy: { endsAt: "asc" },
    take: 3,
    select: {
      id: true,
      name: true,
      description: true,
      endsAt: true,
      discountType: true,
      discountValue: true,
    },
  }),
]);

  // Favorites of the current user (if logged in) for the products shown
  const user = await getCurrentUser();

  const favoriteRows = user
    ? await prisma.favorite.findMany({
        where: {
          userId: user.id,
          productId: { in: products.map((p) => p.id) },
        },
        select: { productId: true },
      })
    : [];

  const favoriteIds = new Set(favoriteRows.map((f) => f.productId));

  const content = isArabic
    ? {
      promotions: "العروض الحالية", promoUntil: "حتى",
        viewAllProducts: "عرض جميع المنتجات",
        announcement: "مرحباً بكم في سوقنا الإلكتروني",
        search: "ابحث عن المنتجات التي تريدها...",
        categories: "تسوق حسب الفئة",
        allCategories: "جميع الفئات",
        heroTitle: "كل ما تحتاجه، في مكان واحد",
        heroDescription: "اكتشف منتجات متنوعة من البائعين المحليين في تشاد.",
        shopNow: "تسوق الآن",
        dashboard: "لوحة التحكم",
        featured: "منتجات مميزة",
        viewAll: "عرض الكل",
        new: "منتج جديد",
        benefits: "لماذا تختار TCHADO؟",
        delivery: "توصيل قريب منك",
        deliveryText: "خدمة توصيل تتوسع لتشمل مدن تشاد.",
        secure: "تسوق بثقة",
        secureText: "تجربة شراء واضحة وآمنة.",
        local: "ندعم التجارة المحلية",
        localText: "نربط المشترين بالبائعين في تشاد.",
        footer: "سوق كل التشاديين.",
      }
    : {promotions: "Promotions en cours", promoUntil: "Jusqu'au",
        viewAllProducts: "Voir tous les produits",
        announcement: "Bienvenue sur le marché de tous les Tchadiens 🇹🇩",
        search: "Rechercher un produit, une marque...",
        categories: "Acheter par catégorie",
        allCategories: "Toutes les catégories",
        heroTitle: "Tout ce qu'il vous faut, au même endroit.",
        heroDescription:
          "Découvrez des milliers de possibilités auprès des vendeurs du Tchad.",
        shopNow: "Découvrir les produits",
        dashboard: "Tableau de bord",
        featured: "Produits populaires",
        viewAll: "Voir tout",
        new: "À découvrir",
        benefits: "Pourquoi choisir TCHADO ?",
        delivery: "Livraison de proximité",
        deliveryText: "Un service de livraison qui s'étend à travers le Tchad.",
        secure: "Achetez en confiance",
        secureText: "Une expérience d'achat claire et transparente.",
        local: "Soutenons le commerce local",
        localText: "Nous connectons les acheteurs aux vendeurs tchadiens.",
        footer: "Le marché de tous les Tchadiens.",
      };

  return (
    <main className="min-h-screen bg-[#F8F8F5]">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-8 lg:px-8 lg:pt-12">
        <div className="relative overflow-hidden rounded-[28px] bg-[#123B46] px-6 py-14 text-white sm:px-12 sm:py-20">
          <div className="relative z-10 max-w-2xl">
            <span className="mb-5 inline-block rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-[#E9A83A]">
              {isArabic
                ? "سوق كل التشاديين 🇹🇩"
                : "LE MARCHÉ DE TOUS LES TCHADIENS 🇹🇩"}
            </span>

            <h1 className="max-w-xl text-4xl font-black leading-tight tracking-tight sm:text-6xl">
              {content.heroTitle}
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-white/75 sm:text-base">
              {content.heroDescription}
            </p>
              <SearchBar
  locale={locale}
  placeholder={content.search}
  buttonLabel={isArabic ? "بحث" : "Rechercher"}
  className="mt-6 max-w-lg text-[#252B2D]"
/>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#products"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E9A83A] px-6 py-4 text-sm font-bold text-[#252B2D] transition hover:bg-[#F2BC60]"
              >
                {content.shopNow}
                <ArrowRight size={18} />
              </a>
            </div>
          </div>

          {/* Decorative shapes */}
          <div className="pointer-events-none absolute -end-20 -top-20 h-80 w-80 rounded-full border-[35px] border-[#E9A83A]/15" />

          <div className="pointer-events-none absolute -bottom-32 end-40 h-72 w-72 rounded-full bg-[#E85D3F]/20 blur-3xl" />

          <div className="pointer-events-none absolute bottom-10 end-12 hidden rotate-12 rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm lg:block">
            <ShoppingBag size={90} className="text-[#E9A83A]" />
          </div>
        </div>
      </section>

      {promotions.length > 0 && (
  <section className="mx-auto max-w-7xl px-4 pt-12 lg:px-8">
    <div className="mb-5 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-2xl font-black text-[#123B46]">
        <Tag size={24} className="text-[#E85D3F]" />
        {content.promotions}
      </h2>
      <Link
        href={`/${locale}/promotions`}
        className="flex items-center gap-2 text-sm font-bold text-[#123B46] hover:text-[#E85D3F]"
      >
        {content.viewAll}
        <ArrowRight size={17} />
      </Link>
    </div>

    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {promotions.map((promo) => (
        <Link
          key={promo.id}
          href={`/${locale}/promotions?promo=${promo.id}`}
          className="rounded-2xl bg-gradient-to-br from-[#E85D3F] to-[#E9A83A] p-6 text-white transition hover:-translate-y-1 hover:shadow-lg"
        >
          <p className="text-3xl font-black">{promoLabel(promo, locale)}</p>
          <h3 className="mt-2 text-lg font-bold">{promo.name}</h3>
          {promo.description && (
            <p className="mt-1 text-sm text-white/85">{promo.description}</p>
          )}
          <p className="mt-4 text-xs font-semibold text-white/80">
            {content.promoUntil}{" "}
            {new Intl.DateTimeFormat(isArabic ? "ar-TD" : "fr-FR", {
              dateStyle: "long",
            }).format(promo.endsAt)}
          </p>
        </Link>
      ))}
    </div>
  </section>
)}

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-14 lg:px-8">
        <div className="mb-7 flex items-center justify-between">
          <h2 className="text-2xl font-black text-[#123B46] sm:text-3xl">
            {content.categories}
          </h2>

          <Link
            href={`/${locale}/categories`}
            className="flex items-center gap-2 text-sm font-bold text-[#123B46] hover:text-[#E85D3F]"
          >
            {content.allCategories}
            <ArrowRight size={17} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-4">
          {categories.map((category, index) => {
            const Icon = categoryIcons[index % categoryIcons.length];

            return (
              <Link
                key={category.id}
                href={`/${locale}/categories/${category.slug}`}
                className="group rounded-2xl border border-gray-100 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F6F2E9] text-[#123B46] transition group-hover:bg-[#E9A83A]">
                  <Icon size={27} />
                </div>

                <h3 className="font-bold text-[#252B2D]">
                  {isArabic
                    ? categoryArabic[category.slug] ?? category.name
                    : category.name}
                </h3>

                <p className="mt-1 text-xs text-gray-400">
                  {category._count.products} produits
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured products */}
      <section id="products" className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#E85D3F]">
                {content.new}
              </p>

              <h2 className="text-2xl font-black text-[#123B46] sm:text-3xl">
                {content.featured}
              </h2>
            </div>

            <Link
              href={`/${locale}/products`}
              className="flex items-center gap-2 text-sm font-bold text-[#123B46] hover:text-[#E85D3F]"
            >
              {content.viewAll}
              <ArrowRight size={17} />
            </Link>
          </div>

          {products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center">
              <ShoppingBag className="mx-auto mb-4 text-gray-400" size={35} />
              <p className="font-semibold text-gray-600">
                Aucun produit disponible pour le moment.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product, index) => (
  <ProductCard
    key={product.id}
    product={product}
    index={index}
    locale={locale}
    categoryLabel={product.category.name}
    badgeLabel={content.new}
    isFavorited={favoriteIds.has(product.id)}
  />
))}
            </div>
          )}
        </div>
      </section>

      {/* Why TCHADO */}
      <section className="mx-auto max-w-7xl px-4 py-16 lg:px-8">
        <h2 className="mb-10 text-center text-2xl font-black text-[#123B46] sm:text-3xl">
          {content.benefits}
        </h2>

        <div className="grid gap-6 sm:grid-cols-3">
          {[
            {
              icon: Truck,
              title: content.delivery,
              description: content.deliveryText,
            },
            {
              icon: ShieldCheck,
              title: content.secure,
              description: content.secureText,
            },
            {
              icon: Store,
              title: content.local,
              description: content.localText,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl bg-white p-7 text-center shadow-sm"
            >
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F6F2E9] text-[#123B46]">
                <item.icon size={27} />
              </div>

              <h3 className="mb-3 font-bold text-[#123B46]">{item.title}</h3>

              <p className="text-sm leading-6 text-gray-500">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#123B46] px-4 py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 sm:flex-row">
          <div>
            <h2 className="text-3xl font-black">
              TCHADO<span className="text-[#E9A83A]">.</span>
            </h2>

            <p className="mt-3 text-sm text-white/70">{content.footer}</p>

            <p className="mt-2 text-sm font-semibold text-[#E9A83A]">
              Tout est là !
            </p>
          </div>

          <div className="text-sm text-white/60">
            © <CurrentYear /> TCHADO. Tous droits réservés.
          </div>
        </div>
      </footer>
    </main>
  );
}
