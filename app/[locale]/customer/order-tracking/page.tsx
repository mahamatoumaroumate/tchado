import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Check, Search } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format-price";
import { statusBadgeClass, statusLabel, trackingSteps } from "@/lib/order-status";
import { requireCustomer } from "@/lib/require-customer";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ order?: string }>;
};

export default function OrderTrackingPage({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={<main className="min-h-screen bg-[#F8F8F5] p-6 text-sm text-gray-500">…</main>}
    >
      <OrderTrackingContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderTrackingContent({ params, searchParams }: Props) {
  await connection();

  const { locale } = await params;
  const { order: orderParam } = await searchParams;
  const isArabic = locale === "ar";

  const user = await requireCustomer(locale, `/${locale}/customer/order-tracking`);

  const orderNumber = Number.parseInt(orderParam ?? "", 10);
  const hasQuery = !!orderParam?.trim();

  // A customer can only ever see their OWN orders
  const [order, recent] = await Promise.all([
    Number.isInteger(orderNumber)
      ? prisma.order.findFirst({
          where: { orderNumber, userId: user.id },
          include: { items: { select: { id: true, name: true, price: true, quantity: true } } },
        })
      : null,
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, orderNumber: true, status: true },
    }),
  ]);

  const t = isArabic
    ? {
        title: "تتبع الطلب",
        subtitle: "أدخل رقم طلبك لمعرفة حالته.",
        placeholder: "رقم الطلب",
        search: "بحث",
        recent: "طلباتك الأخيرة",
        notFound: "لم يتم العثور على هذا الطلب في حسابك.",
        order: "طلب رقم",
        placedOn: "تاريخ الطلب",
        cancelled: "تم إلغاء هذا الطلب.",
        items: "المنتجات",
        shipping: "عنوان التوصيل",
        total: "الإجمالي",
        notes: "ملاحظات",
        thanks: "شكراً! تم استلام طلبك.",
        all: "كل طلباتي",
      }
    : {
        title: "Suivi de commande",
        subtitle: "Entrez le numéro de votre commande pour voir son état.",
        placeholder: "Numéro de commande",
        search: "Rechercher",
        recent: "Vos dernières commandes",
        notFound: "Cette commande est introuvable dans votre compte.",
        order: "Commande n°",
        placedOn: "Passée le",
        cancelled: "Cette commande a été annulée.",
        items: "Articles",
        shipping: "Adresse de livraison",
        total: "Total",
        notes: "Notes",
        thanks: "Merci ! Votre commande a bien été enregistrée.",
        all: "Toutes mes commandes",
      };

  const dateFmt = new Intl.DateTimeFormat(isArabic ? "ar-TD" : "fr-FR", {
    dateStyle: "long",
    timeStyle: "short",
  });

  const currentStep = order ? trackingSteps.findIndex((s) => s === order.status) : -1;

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="min-h-screen bg-[#F8F8F5]">
      <div className="mx-auto max-w-3xl px-4 py-8 max-[430px]:px-3 max-[430px]:py-5 lg:px-8">
        <h1 className="text-3xl font-black tracking-tight text-[#123B46] max-[430px]:text-2xl sm:text-4xl">
          {t.title}
        </h1>
        <p className="mt-2 text-sm text-gray-500">{t.subtitle}</p>

        {/* Search by order number (plain GET form) */}
        <form className="mt-5 flex gap-2" action={`/${locale}/customer/order-tracking`}>
          <input
            name="order"
            inputMode="numeric"
            defaultValue={orderParam ?? ""}
            placeholder={t.placeholder}
            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#123B46]"
          />
          <button className="inline-flex items-center gap-2 rounded-xl bg-[#123B46] px-5 py-3 text-sm font-bold text-white hover:bg-[#1B5361]">
            <Search size={16} />
            <span className="max-[430px]:hidden">{t.search}</span>
          </button>
        </form>

        {/* Recent orders as quick picks */}
        {recent.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">{t.recent}</p>
            <div className="flex flex-wrap gap-2">
              {recent.map((r) => (
                <Link
                  key={r.id}
                  href={`/${locale}/customer/order-tracking?order=${r.orderNumber}`}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    order?.id === r.id
                      ? "border-[#123B46] bg-[#123B46] text-white"
                      : "border-gray-200 bg-white text-[#123B46] hover:bg-[#F6F2E9]"
                  }`}
                >
                  #{r.orderNumber}
                </Link>
              ))}
              <Link
                href={`/${locale}/customer/my-orders`}
                className="px-2 py-1.5 text-xs font-semibold text-gray-500 underline"
              >
                {t.all}
              </Link>
            </div>
          </div>
        )}

        {/* Not found */}
        {hasQuery && !order && (
          <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {t.notFound}
          </p>
        )}

        {/* Order details */}
        {order && (
          <section className="mt-6 space-y-4">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xl font-black text-[#123B46]">
                    {t.order} {order.orderNumber}
                  </p>
                  <p className="text-xs text-gray-400">
                    {t.placedOn} {dateFmt.format(order.createdAt)}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadgeClass[order.status]}`}>
                  {statusLabel(order.status, locale)}
                </span>
              </div>

              {order.status === "PENDING" && (
                <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-green-700">
                  {t.thanks}
                </p>
              )}

              {/* Timeline: vertical on phones, horizontal from sm */}
              {order.status === "CANCELLED" ? (
                <p className="mt-5 rounded-lg bg-red-50 px-3 py-3 text-sm font-semibold text-red-700">
                  {t.cancelled}
                </p>
              ) : (
                <ol className="mt-6 flex flex-col gap-4 sm:flex-row sm:gap-0">
                  {trackingSteps.map((step, index) => {
                    const done = index <= currentStep;
                    const isLast = index === trackingSteps.length - 1;

                    return (
                      <li key={step} className="flex items-center gap-3 sm:flex-1 sm:flex-col sm:gap-2">
                        <div className="flex items-center sm:w-full sm:justify-center">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black ${
                              done
                                ? "border-[#123B46] bg-[#123B46] text-white"
                                : "border-gray-200 bg-white text-gray-300"
                            }`}
                          >
                            {done ? <Check size={16} /> : index + 1}
                          </span>
                        </div>
                        <span
                          className={`text-sm font-semibold sm:text-center sm:text-xs ${
                            done ? "text-[#123B46]" : "text-gray-400"
                          }`}
                        >
                          {statusLabel(step, locale)}
                        </span>
                        {!isLast && <span className="sr-only">→</span>}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Items */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-4">
              <h2 className="mb-3 text-base font-black text-[#123B46]">{t.items}</h2>
              <ul className="space-y-2 text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span className="min-w-0 text-gray-600">
                      {item.quantity} × {item.name}
                    </span>
                    <span className="shrink-0 font-semibold text-[#123B46]">
                      {formatPrice(item.price * item.quantity, locale)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t border-gray-100 pt-3">
                <span className="font-bold text-[#123B46]">{t.total}</span>
                <span className="text-lg font-black text-[#123B46]">
                  {formatPrice(order.total, locale)}
                </span>
              </div>
            </div>

            {/* Shipping */}
            <div className="rounded-2xl border border-gray-100 bg-white p-5 text-sm text-gray-600 max-[430px]:p-4">
              <h2 className="mb-3 text-base font-black text-[#123B46]">{t.shipping}</h2>
              <p className="font-semibold text-[#252B2D]">{order.shippingName}</p>
              <p>{order.shippingPhone}</p>
              <p>
                {order.shippingAddress}, {order.shippingCity}
              </p>
              {order.notes && (
                <p className="mt-2 text-xs text-gray-400">
                  {t.notes}: {order.notes}
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
