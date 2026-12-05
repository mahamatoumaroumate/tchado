import { prisma } from "@/lib/prisma";
import { liveWhere, promoSelect } from "@/lib/promotion";
import { bestPromotion } from "@/lib/pricing";

export type CartLine = {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitPrice: number; // price after the best live promotion
  originalPrice: number;
  hasDiscount: boolean;
  quantity: number;
  stock: number;
  ok: boolean; // product still active and enough stock for this quantity
  lineTotal: number;
};

/** Loads a user's cart with up-to-date prices (live promotions included). */
export async function getCart(userId: string) {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          imageUrl: true,
          stock: true,
          status: true,
          promotions: { where: liveWhere(new Date()), select: promoSelect },
        },
      },
    },
  });

  const lines: CartLine[] = items.map((item) => {
    const p = item.product;
    const originalPrice = Number(p.price);
    const { finalPrice, hasDiscount } = bestPromotion(originalPrice, p.promotions);
    const unitPrice = Math.round(finalPrice);

    return {
      productId: p.id,
      name: p.name,
      imageUrl: p.imageUrl,
      unitPrice,
      originalPrice,
      hasDiscount,
      quantity: item.quantity,
      stock: p.stock,
      ok: p.status === "ACTIVE" && p.stock >= item.quantity && item.quantity > 0,
      lineTotal: unitPrice * item.quantity,
    };
  });

  return {
    lines,
    total: lines.reduce((sum, l) => sum + l.lineTotal, 0),
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    canCheckout: lines.length > 0 && lines.every((l) => l.ok),
  };
}
