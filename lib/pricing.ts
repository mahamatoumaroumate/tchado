export type PromoLike = {
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
};

export function discountedPrice(price: number, promo: PromoLike) {
  const off =
    promo.discountType === "PERCENT"
      ? Math.round((price * promo.discountValue) / 100)
      : promo.discountValue;
  return Math.max(0, price - off);
}

/** Picks the promotion that gives the lowest price. */
export function bestPromotion(price: number, promos: PromoLike[]) {
  let finalPrice = price;
  for (const p of promos) {
    const candidate = discountedPrice(price, p);
    if (candidate < finalPrice) finalPrice = candidate;
  }
  const hasDiscount = finalPrice < price;
  const percentOff = hasDiscount ? Math.round((1 - finalPrice / price) * 100) : 0;
  return { finalPrice, hasDiscount, percentOff };
}


export const formatPrice = (price: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-TD" : "fr-FR", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(price);

export const promoLabel = (p: PromoLike, locale: string) =>
  p.discountType === "PERCENT"
    ? `-${p.discountValue}%`
    : `-${formatPrice(p.discountValue, locale)}`;