import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { AlertTriangle, ShoppingBag, ShoppingCart } from "lucide-react";

import { getCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format-price";
import { requireCustomer } from "@/lib/require-customer";
import { CartItemControls } from "./cart-item-controls";

type Props = { params: Promise<{ locale: string }> };

export default function CartPage({ params }: Props) {
  return (
    <Suspense
      fallback={<main className="min-h-screen bg-[#F8F8F5] p-6 text-sm text-gray-500">…</main>}
    >
      <CartContent params={params} />
    </Suspense>
  );
}

async function CartContent({ params }: Props) {
  await connection();

  const { locale } = await params;
  const isArabic = locale === "ar";

  // Not logged in -> login page. Logged in -> their saved cart.
  const user = await requireCustomer(locale, `/${locale}/customer/cart`);
  const { lines, total, itemCount, canCheckout } = await getCart(user.id);

  const t = isArabic
    ? {
        title: "سلتي",
        items: "منتج",
        emptyTitle: "سلتك فارغة",
        emptyText: "أضف بعض المنتجات لتظهر هنا.",
        browse: "تصفح المنتجات",
        summary: "ملخص الطلب",
        subtotal: "المجموع الفرعي",
        total: "الإجمالي",
        checkout: "إتمام الطلب",
        continue: "متابعة التسوق",
        remove: "إزالة",
        problem: "المخزون غير كافٍ أو المنتج غير متاح. عدّل الكمية.",
        fixFirst: "عدّل العناصر المشار إليها قبل المتابعة.",
      }
    : {
        title: "Mon panier",
        items: "article(s)",
        emptyTitle: "Votre panier est vide",
        emptyText: "Ajoutez des produits : ils apparaîtront ici.",
        browse: "Découvrir les produits",
        summary: "Récapitulatif",
        subtotal: "Sous-total",
        total: "Total",
        checkout: "Passer la commande",
        continue: "Continuer mes achats",
        remove: "Retirer",
        problem: "Stock insuffisant ou produit indisponible. Ajustez la quantité.",
        fixFirst: "Corrigez les articles signalés avant de continuer.",
      };

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="min-h-screen bg-[#F8F8F5]">
      <div className="mx-auto max-w-6xl px-4 py-8 max-[430px]:px-3 max-[430px]:py-5 lg:px-8">
        <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight text-[#123B46] max-[430px]:text-2xl sm:text-4xl">
          <ShoppingCart className="text-[#E85D3F]" />
          {t.title}
          {itemCount > 0 && (
            <span className="text-base font-semibold text-gray-400">
              ({itemCount} {t.items})
            </span>
          )}
        </h1>

        {lines.length === 0 ? (
          <div className="mt-8 flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <ShoppingBag size={55} strokeWidth={1} className="mb-5 text-gray-300" />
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
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
            {/* Items */}
            <ul className="space-y-3">
              {lines.map((line) => (
                <li
                  key={line.productId}
                  className={`flex gap-4 rounded-2xl border bg-white p-4 max-[430px]:gap-3 max-[430px]:p-3 ${
                    line.ok ? "border-gray-100" : "border-red-200"
                  }`}
                >
                  <Link
                    href={`/${locale}/products/${line.productId}`}
                    className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F6F2E9] max-[430px]:size-20"
                  >
                    {line.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={line.imageUrl} alt={line.name} className="h-full w-full object-cover" />
                    ) : (
                      <ShoppingBag size={32} strokeWidth={1} className="text-[#123B46]/35" />
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/${locale}/products/${line.productId}`}
                      className="line-clamp-2 text-sm font-bold text-[#252B2D] hover:text-[#E85D3F] sm:text-base"
                    >
                      {line.name}
                    </Link>

                    <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                      <span
                        className={`text-sm font-black ${
                          line.hasDiscount ? "text-[#E85D3F]" : "text-[#123B46]"
                        }`}
                      >
                        {formatPrice(line.unitPrice, locale)}
                      </span>
                      {line.hasDiscount && (
                        <span className="text-xs text-gray-400 line-through">
                          {formatPrice(line.originalPrice, locale)}
                        </span>
                      )}
                    </div>

                    {!line.ok && (
                      <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-red-600">
                        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                        {t.problem}
                      </p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                      <CartItemControls
                        productId={line.productId}
                        quantity={line.quantity}
                        stock={line.stock}
                        removeLabel={t.remove}
                      />
                      <p className="text-base font-black text-[#123B46]">
                        {formatPrice(line.lineTotal, locale)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Summary */}
            <aside className="h-fit rounded-2xl border border-gray-100 bg-white p-5 lg:sticky lg:top-28">
              <h2 className="mb-4 text-lg font-black text-[#123B46]">{t.summary}</h2>

              <div className="flex items-center justify-between text-sm text-gray-500">
                <span>{t.subtotal}</span>
                <span>{formatPrice(total, locale)}</span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
                <span className="font-bold text-[#123B46]">{t.total}</span>
                <span className="text-xl font-black text-[#123B46]">{formatPrice(total, locale)}</span>
              </div>

              {canCheckout ? (
                <Link
                  href={`/${locale}/customer/checkout`}
                  className="mt-5 flex w-full items-center justify-center rounded-xl bg-[#123B46] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#1B5361]"
                >
                  {t.checkout}
                </Link>
              ) : (
                <>
                  <span className="mt-5 flex w-full cursor-not-allowed items-center justify-center rounded-xl bg-gray-200 px-5 py-4 text-sm font-bold text-gray-400">
                    {t.checkout}
                  </span>
                  <p className="mt-2 text-center text-xs text-red-600">{t.fixFirst}</p>
                </>
              )}

              <Link
                href={`/${locale}/products`}
                className="mt-3 block text-center text-sm font-semibold text-[#123B46] hover:text-[#E85D3F]"
              >
                {t.continue}
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
