import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ShoppingBag } from "lucide-react";

import { getCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format-price";
import { requireCustomer } from "@/lib/require-customer";
import { CheckoutForm, type CheckoutText } from "./checkout-form";

type Props = { params: Promise<{ locale: string }> };

export default function CheckoutPage({ params }: Props) {
  return (
    <Suspense
      fallback={<main className="min-h-screen bg-[#F8F8F5] p-6 text-sm text-gray-500">…</main>}
    >
      <CheckoutContent params={params} />
    </Suspense>
  );
}

async function CheckoutContent({ params }: Props) {
  await connection();

  const { locale } = await params;
  const isArabic = locale === "ar";

  const user = await requireCustomer(locale, `/${locale}/customer/checkout`);
  const { lines, total, canCheckout } = await getCart(user.id);

  // nothing to order (or something is out of stock) -> back to the cart
  if (!canCheckout) redirect(`/${locale}/customer/cart`);

  const t = isArabic
    ? {
        title: "إتمام الطلب",
        back: "العودة إلى السلة",
        delivery: "معلومات التوصيل",
        summary: "ملخص الطلب",
        total: "الإجمالي",
      }
    : {
        title: "Passer la commande",
        back: "Retour au panier",
        delivery: "Informations de livraison",
        summary: "Récapitulatif",
        total: "Total",
      };

  const form: CheckoutText = isArabic
    ? {
        name: "الاسم الكامل",
        phone: "رقم الهاتف",
        address: "العنوان",
        city: "المدينة",
        notes: "ملاحظات",
        notesHint: "اختياري",
        place: "تأكيد الطلب",
        placing: "جارٍ إرسال الطلب…",
        payment: "الدفع عند الاستلام.",
        invalid: "يرجى التحقق من الحقول المحددة.",
        errors: {
          empty: "سلتك فارغة.",
          stock: "لم يعد المخزون كافياً لبعض المنتجات. راجع سلتك.",
          failed: "حدث خطأ. حاول مرة أخرى.",
        },
      }
    : {
        name: "Nom complet",
        phone: "Téléphone",
        address: "Adresse",
        city: "Ville",
        notes: "Notes",
        notesHint: "facultatif",
        place: "Confirmer la commande",
        placing: "Envoi de la commande…",
        payment: "Paiement à la livraison.",
        invalid: "Veuillez vérifier les champs indiqués.",
        errors: {
          empty: "Votre panier est vide.",
          stock: "Le stock n'est plus suffisant pour certains produits. Vérifiez votre panier.",
          failed: "Une erreur est survenue. Réessayez.",
        },
      };

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="min-h-screen bg-[#F8F8F5]">
      <div className="mx-auto max-w-6xl px-4 py-8 max-[430px]:px-3 max-[430px]:py-5 lg:px-8">
        <Link
          href={`/${locale}/customer/cart`}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#123B46] hover:text-[#E85D3F]"
        >
          <ArrowLeft size={18} className="rtl:rotate-180" />
          {t.back}
        </Link>

        <h1 className="text-3xl font-black tracking-tight text-[#123B46] max-[430px]:text-2xl sm:text-4xl">
          {t.title}
        </h1>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <section>
            <h2 className="mb-3 text-lg font-black text-[#123B46]">{t.delivery}</h2>
            <CheckoutForm locale={locale} defaultName={user.name} t={form} />
          </section>

          <aside className="h-fit rounded-2xl border border-gray-100 bg-white p-5 max-[430px]:p-4 lg:sticky lg:top-28">
            <h2 className="mb-4 text-lg font-black text-[#123B46]">{t.summary}</h2>

            <ul className="space-y-3">
              {lines.map((line) => (
                <li key={line.productId} className="flex items-center gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F6F2E9]">
                    {line.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={line.imageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ShoppingBag size={20} className="text-[#123B46]/35" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 block text-sm font-semibold text-[#252B2D]">
                      {line.name}
                    </span>
                    <span className="text-xs text-gray-400">
                      {line.quantity} × {formatPrice(line.unitPrice, locale)}
                    </span>
                  </span>
                  <span className="text-sm font-bold text-[#123B46]">
                    {formatPrice(line.lineTotal, locale)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
              <span className="font-bold text-[#123B46]">{t.total}</span>
              <span className="text-xl font-black text-[#123B46]">{formatPrice(total, locale)}</span>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
