import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  Package,
  PackageX,
  FileEdit,
  CheckCircle2,
  Settings,
  Users,
  Tag,
} from "lucide-react";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { liveWhere } from "@/lib/promotion";

type Props = {
  params: Promise<{ locale: string }>;
};

/* Page entry: renders a fallback instantly, streams the content in */
export default function AdminDashboardPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="p-6 lg:p-10">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl bg-gray-200"
              />
            ))}
          </div>
        </div>
      }
    >
      <AdminDashboardContent params={params} />
    </Suspense>
  );
}

async function AdminDashboardContent({ params }: Props) {
  const { locale } = await params;

  // Render at request time (database + session dependent)
  await connection();

  // Only admins can see this page
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "ADMIN") redirect(`/${locale}`);

  const isArabic = locale === "ar";

  const [
    customersCount,
    activeProducts,
    draftProducts,
    outOfStock,
    livePromotions,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "BUYER" } }),
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.product.count({ where: { status: "DRAFT" } }),
    prisma.product.count({ where: { status: "ACTIVE", stock: 0 } }),
    prisma.promotion.count({ where: liveWhere(new Date()) }),
  ]);

  const fmt = (n: number) =>
    new Intl.NumberFormat(isArabic ? "ar-TD" : "fr-FR").format(n);

  const content = isArabic
    ? {
        title: "لوحة التحكم",
        welcome: `مرحباً، ${user.name}`,
        subtitle: "نظرة عامة على متجرك وإدارة كل أقسامه من مكان واحد.",
        open: "فتح",
        customers: "العملاء",
        customersText: "إدارة حسابات العملاء.",
        orders: "الطلبات",
        ordersText: "متابعة الطلبات وحالتها.",
        products: "المنتجات",
        productsText: "إضافة المنتجات وتعديلها.",
        promotions: "العروض",
        promotionsText: "إنشاء العروض والخصومات وإدارتها.",
        settings: "الإعدادات",
        settingsText: "ضبط إعدادات المتجر.",
        sections: "الأقسام",
        overview: "نظرة عامة",
        activeProducts: "منتجات نشطة",
        draftProducts: "مسودات",
        outOfStock: "نفد المخزون",
        buyers: "العملاء المسجلون",
        livePromotions: "عروض جارية",
      }
    : {
        title: "Tableau de bord",
        welcome: `Bonjour, ${user.name}`,
        subtitle:
          "Un aperçu de votre boutique et un accès rapide à toutes les sections.",
        open: "Ouvrir",
        customers: "Clients",
        customersText: "Gérer les comptes clients.",
        orders: "Commandes",
        ordersText: "Suivre les commandes et leur statut.",
        products: "Produits",
        productsText: "Ajouter et modifier les produits.",
        promotions: "Promotions",
        promotionsText: "Créer et gérer les promotions et réductions.",
        settings: "Paramètres",
        settingsText: "Configurer la boutique.",
        sections: "Sections",
        overview: "Aperçu",
        activeProducts: "Produits actifs",
        draftProducts: "Brouillons",
        outOfStock: "Rupture de stock",
        buyers: "Clients inscrits",
        livePromotions: "Promotions en cours",
      };

  const stats = [
    {
      icon: Users,
      label: content.buyers,
      value: customersCount,
      tone: "bg-[#F6F2E9] text-[#123B46]",
    },
    {
      icon: CheckCircle2,
      label: content.activeProducts,
      value: activeProducts,
      tone: "bg-[#EDF3F2] text-[#123B46]",
    },
    {
      icon: FileEdit,
      label: content.draftProducts,
      value: draftProducts,
      tone: "bg-[#F6F2E9] text-[#123B46]",
    },
    {
      icon: PackageX,
      label: content.outOfStock,
      value: outOfStock,
      tone: "bg-[#E85D3F]/10 text-[#E85D3F]",
    },
    {
      icon: Tag,
      label: content.livePromotions,
      value: livePromotions,
      tone: "bg-[#E9A83A]/20 text-[#123B46]",
    },
  ];

  const sections = [
    {
      href: `/${locale}/admin/customers`,
      icon: Users,
      label: content.customers,
      description: content.customersText,
    },
    {
      href: `/${locale}/admin/orders`,
      icon: ClipboardList,
      label: content.orders,
      description: content.ordersText,
    },
    {
      href: `/${locale}/admin/products`,
      icon: Package,
      label: content.products,
      description: content.productsText,
    },
    {
      href: `/${locale}/admin/promotions`,
      icon: Tag,
      label: content.promotions,
      description: content.promotionsText,
    },
    {
      href: `/${locale}/admin/settings`,
      icon: Settings,
      label: content.settings,
      description: content.settingsText,
    },
  ];

  return (
    <div className="p-6 lg:p-10">
      {/* Heading */}
      <div className="mb-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#E85D3F]">
          {content.title}
        </p>

        <h1 className="text-2xl font-black text-[#123B46] sm:text-3xl">
          {content.welcome}
        </h1>

        <p className="mt-2 max-w-xl text-sm text-gray-500">
          {content.subtitle}
        </p>
      </div>

      {/* Overview numbers */}
      <section className="mb-12">
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-gray-400">
          {content.overview}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {stats.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5"
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}
              >
                <item.icon size={24} />
              </div>

              <div>
                <p className="text-2xl font-black text-[#123B46]">
                  {fmt(item.value)}
                </p>
                <p className="text-xs text-gray-400">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section links */}
      <section>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-widest text-gray-400">
          {content.sections}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {sections.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-gray-100 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F6F2E9] text-[#123B46] transition group-hover:bg-[#E9A83A]">
                <item.icon size={24} />
              </div>

              <h3 className="font-bold text-[#252B2D]">{item.label}</h3>
              <p className="mt-1 text-xs text-gray-400">{item.description}</p>

              <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#123B46] group-hover:text-[#E85D3F]">
                {content.open}
                <ArrowRight size={16} className="rtl:rotate-180" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}