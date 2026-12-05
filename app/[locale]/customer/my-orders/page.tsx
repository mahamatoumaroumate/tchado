import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { PackageSearch, Truck } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format-price";
import { statusBadgeClass, statusLabel } from "@/lib/order-status";
import { requireCustomer } from "@/lib/require-customer";

type Props = { params: Promise<{ locale: string }> };

export default function MyOrdersPage({ params }: Props) {
  return (
    <Suspense
      fallback={<main className="min-h-screen bg-[#F8F8F5] p-6 text-sm text-gray-500">…</main>}
    >
      <MyOrdersContent params={params} />
    </Suspense>
  );
}

async function MyOrdersContent({ params }: Props) {
  await connection();

  const { locale } = await params;
  const isArabic = locale === "ar";

  const user = await requireCustomer(locale, `/${locale}/customer/my-orders`);

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { items: { select: { id: true, name: true, price: true, quantity: true } } },
  });

  const t = isArabic
    ? {
        title: "طلباتي",
        order: "طلب رقم",
        items: "منتج",
        track: "تتبع الطلب",
        emptyTitle: "لا توجد طلبات بعد",
        emptyText: "ستظهر طلباتك هنا بعد أول عملية شراء.",
        browse: "تصفح المنتجات",
        total: "الإجمالي",
      }
    : {
        title: "Mes commandes",
        order: "Commande n°",
        items: "article(s)",
        track: "Suivre la commande",
        emptyTitle: "Aucune commande pour le moment",
        emptyText: "Vos commandes apparaîtront ici après votre premier achat.",
        browse: "Découvrir les produits",
        total: "Total",
      };

  const dateFmt = new Intl.DateTimeFormat(isArabic ? "ar-TD" : "fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="min-h-screen bg-[#F8F8F5]">
      <div className="mx-auto max-w-4xl px-4 py-8 max-[430px]:px-3 max-[430px]:py-5 lg:px-8">
        <h1 className="text-3xl font-black tracking-tight text-[#123B46] max-[430px]:text-2xl sm:text-4xl">
          {t.title}
        </h1>

        {orders.length === 0 ? (
          <div className="mt-8 flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <PackageSearch size={55} strokeWidth={1} className="mb-5 text-gray-300" />
            <h2 className="text-lg font-bold text-[#123B46]">{t.emptyTitle}</h2>
            <p className="mt-1 text-sm text-gray-500">{t.emptyText}</p>
            <Link
              href={`/${locale}/products`}
              className="mt-5 rounded-xl bg-[#123B46] px-5 py-3 text-sm font-bold text-white hover:bg-[#1B5361]"
            >
              {t.browse}
            </Link>
          </div>
        ) : (
          <ul className="mt-6 space-y-4">
            {orders.map((order) => {
              const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

              return (
                <li
                  key={order.id}
                  className="rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-black text-[#123B46]">
                        {t.order} {order.orderNumber}
                      </p>
                      <p className="text-xs text-gray-400">{dateFmt.format(order.createdAt)}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadgeClass[order.status]}`}
                    >
                      {statusLabel(order.status, locale)}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-1 border-t border-gray-100 pt-3 text-sm text-gray-600">
                    {order.items.slice(0, 3).map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span className="min-w-0 truncate">
                          {item.quantity} × {item.name}
                        </span>
                        <span className="shrink-0">{formatPrice(item.price * item.quantity, locale)}</span>
                      </li>
                    ))}
                    {order.items.length > 3 && (
                      <li className="text-xs text-gray-400">+ {order.items.length - 3} …</li>
                    )}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <p className="text-sm text-gray-500">
                      {itemCount} {t.items} ·{" "}
                      <span className="font-black text-[#123B46]">
                        {t.total}: {formatPrice(order.total, locale)}
                      </span>
                    </p>
                    <Link
                      href={`/${locale}/customer/order-tracking?order=${order.orderNumber}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#123B46] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1B5361] max-[430px]:w-full max-[430px]:justify-center"
                    >
                      <Truck size={16} />
                      {t.track}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
