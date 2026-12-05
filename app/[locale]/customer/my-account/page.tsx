import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Heart, Package, ShoppingCart, Truck } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { requireCustomer } from "@/lib/require-customer";
import { ProfileForm } from "./profile-form";
import { SettingsForm } from "@/components/settings-form";

type Props = { params: Promise<{ locale: string }> };

const getInitial = (name?: string | null) =>
  Array.from(name?.trim().split(/\s+/)[0] ?? "")[0]?.toUpperCase() ?? "?";

export default function MyAccountPage({ params }: Props) {
  return (
    <Suspense
      fallback={<main className="min-h-screen bg-[#F8F8F5] p-6 text-sm text-gray-500">…</main>}
    >
      <MyAccountContent params={params} />
    </Suspense>
  );
}

async function MyAccountContent({ params }: Props) {
  await connection();

  const { locale } = await params;
  const isArabic = locale === "ar";

  const sessionUser = await requireCustomer(locale, `/${locale}/customer/my-account`);

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      createdAt: true,
      _count: { select: { orders: true, favorites: true, cartItems: true } },
    },
  });
  if (!user) notFound();

  const t = isArabic
    ? {
        title: "حسابي",
        subtitle: "معلوماتك الشخصية وملخص نشاطك.",
        email: "البريد الإلكتروني",
        verified: "مؤكد",
        unverified: "غير مؤكد",
        since: "عضو منذ",
        orders: "طلباتي",
        cart: "السلة",
        favorites: "المفضلة",
        tracking: "تتبع الطلب",
        edit: "تعديل المعلومات",
        form: {
          label: "الاسم",
          save: "حفظ",
          saving: "جارٍ الحفظ…",
          saved: "تم الحفظ.",
          invalid: "الاسم يجب أن يكون بين 2 و80 حرفاً.",
        },
      }
    : {
        title: "Mon compte",
        subtitle: "Vos informations personnelles et un aperçu de votre activité.",
        email: "E-mail",
        verified: "Vérifié",
        unverified: "Non vérifié",
        since: "Membre depuis",
        orders: "Mes commandes",
        cart: "Panier",
        favorites: "Favoris",
        tracking: "Suivi de commande",
        edit: "Modifier mes informations",
        form: {
          label: "Nom",
          save: "Enregistrer",
          saving: "Enregistrement…",
          saved: "Modifications enregistrées.",
          invalid: "Le nom doit contenir entre 2 et 80 caractères.",
        },
      };

  const dateFmt = new Intl.DateTimeFormat(isArabic ? "ar-TD" : "fr-FR", { dateStyle: "long" });

  const stats = [
    { label: t.orders, value: user._count.orders, icon: Package, href: `/${locale}/customer/my-orders` },
    { label: t.cart, value: user._count.cartItems, icon: ShoppingCart, href: `/${locale}/customer/cart` },
    { label: t.favorites, value: user._count.favorites, icon: Heart, href: `/${locale}/products` },
  ];

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="min-h-screen bg-[#F8F8F5]">
      <div className="mx-auto max-w-4xl px-4 py-8 max-[430px]:px-3 max-[430px]:py-5 lg:px-8">
        <h1 className="text-3xl font-black tracking-tight text-[#123B46] max-[430px]:text-2xl sm:text-4xl">
          {t.title}
        </h1>
        <p className="mt-2 text-sm text-gray-500">{t.subtitle}</p>

        {/* Profile card */}
        <section className="mt-6 flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-4">
          <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E9A83A] text-2xl font-black text-[#123B46] max-[430px]:size-16">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              getInitial(user.name)
            )}
          </span>

          <div className="min-w-0">
            <p className="truncate text-xl font-black text-[#123B46]">{user.name}</p>
            <p className="truncate text-sm text-gray-500">{user.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`rounded-full px-2 py-0.5 font-semibold ${
                  user.emailVerified ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
                }`}
              >
                {t.email}: {user.emailVerified ? t.verified : t.unverified}
              </span>
              <span className="text-gray-400">
                {t.since} {dateFmt.format(user.createdAt)}
              </span>
            </div>
          </div>
        </section>

        {/* Quick stats / links */}
        <div className="mt-4 grid grid-cols-3 gap-3 max-[430px]:gap-2">
          {stats.map((stat) => (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl border border-gray-100 bg-white p-4 text-center transition hover:-translate-y-0.5 hover:shadow-md max-[430px]:p-3"
            >
              <stat.icon size={22} className="mx-auto text-[#E85D3F]" />
              <p className="mt-2 text-2xl font-black text-[#123B46]">{stat.value}</p>
              <p className="text-xs font-medium text-gray-500">{stat.label}</p>
            </Link>
          ))}
        </div>

        <Link
          href={`/${locale}/customer/order-tracking`}
          className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-white p-4 text-sm font-bold text-[#123B46] hover:bg-[#F6F2E9]"
        >
          <Truck size={18} />
          {t.tracking}
        </Link>

        {/* Edit */}
        {/* <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-4">
          <h2 className="mb-4 text-lg font-black text-[#123B46]">{t.edit}</h2>
          <ProfileForm name={user.name} t={t.form} />
        </section> */}
      <SettingsForm
            locale={locale}
            user={{
              name: user.name,
              email: user.email,
              image: user.image ?? null,
              emailVerified: user.emailVerified,
            }}
          />
      </div>

      
    </main>
  );
}
