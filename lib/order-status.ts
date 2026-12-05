export type OrderStatusValue =
  | "PENDING"
  | "PAID"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

const labels = {
  fr: {
    PENDING: "En attente",
    PAID: "Payée",
    SHIPPED: "Expédiée",
    DELIVERED: "Livrée",
    CANCELLED: "Annulée",
  },
  ar: {
    PENDING: "قيد الانتظار",
    PAID: "مدفوعة",
    SHIPPED: "تم الشحن",
    DELIVERED: "تم التسليم",
    CANCELLED: "ملغاة",
  },
} as const;

export const statusLabel = (status: OrderStatusValue, locale: string) =>
  labels[locale === "ar" ? "ar" : "fr"][status];

export const statusBadgeClass: Record<OrderStatusValue, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  PAID: "bg-blue-100 text-blue-700",
  SHIPPED: "bg-indigo-100 text-indigo-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

/** The normal order journey (CANCELLED is handled separately) */
export const trackingSteps = ["PENDING", "PAID", "SHIPPED", "DELIVERED"] as const;
