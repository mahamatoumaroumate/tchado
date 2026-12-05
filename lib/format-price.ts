export const formatPrice = (price: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-TD" : "fr-FR", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(price);
