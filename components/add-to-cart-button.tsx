"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, ShoppingCart } from "lucide-react";

import { addToCart } from "@/lib/customer-actions";

type Message = { kind: "added" | "error"; text: string } | null;

export function AddToCartButton({
  productId,
  locale,
  outOfStock = false,
  className = "",
}: {
  productId: string;
  locale: string;
  outOfStock?: boolean;
  /** classes for the wrapper (margins, width, sticky…) */
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<Message>(null);

  const isArabic = locale === "ar";
  const t = isArabic
    ? {
        add: "أضف إلى السلة",
        adding: "جارٍ الإضافة…",
        out: "غير متوفر",
        added: "تمت الإضافة إلى السلة",
        viewCart: "عرض السلة",
        unavailable: "هذا المنتج غير متاح حالياً.",
        outOfStock: "نفدت الكمية.",
        admin: "حسابات المشرفين لا يمكنها الشراء.",
      }
    : {
        add: "Ajouter au panier",
        adding: "Ajout…",
        out: "Rupture de stock",
        added: "Ajouté au panier",
        viewCart: "Voir le panier",
        unavailable: "Ce produit n'est plus disponible.",
        outOfStock: "Stock épuisé.",
        admin: "Les comptes administrateur ne peuvent pas acheter.",
      };

  function handleClick() {
    setMessage(null);
    start(async () => {
      const result = await addToCart(productId, 1);

      // Not logged in -> login first, then come back to this product
      if (result.needsLogin) {
        router.push(`/${locale}/login?next=${encodeURIComponent(pathname)}`);
        return;
      }

      if (result.ok) {
        setMessage({ kind: "added", text: t.added });
        router.refresh();
        return;
      }

      const text =
        result.error === "out_of_stock"
          ? t.outOfStock
          : result.error === "admin"
            ? t.admin
            : t.unavailable;
      setMessage({ kind: "error", text });
    });
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending || outOfStock}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#123B46] px-6 py-4 text-sm font-bold text-white shadow-lg transition hover:bg-[#1B5361] disabled:cursor-not-allowed disabled:opacity-60 max-[430px]:py-3.5 max-[430px]:text-base"
      >
        <ShoppingCart size={18} />
        {outOfStock ? t.out : pending ? t.adding : t.add}
      </button>

      {message && (
        <p
          role="status"
          className={`mt-2 flex flex-wrap items-center gap-x-2 rounded-lg px-3 py-2 text-sm font-semibold ${
            message.kind === "added" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.kind === "added" && <Check size={16} />}
          {message.text}
          {message.kind === "added" && (
            <Link href={`/${locale}/customer/cart`} className="underline">
              {t.viewCart}
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
