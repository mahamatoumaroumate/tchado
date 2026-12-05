"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { liveWhere, promoSelect } from "@/lib/promotion";
import { bestPromotion } from "@/lib/pricing";
import { notifyNewOrder } from "./notify-order";


const MAX_QTY = 99;

const refreshCustomerPages = () => {
  revalidatePath("/[locale]/customer/cart", "page");
  revalidatePath("/[locale]/customer/checkout", "page");
};

/* ------------------------------------------------------------------ */
/* Cart                                                                */
/* ------------------------------------------------------------------ */

export type CartResult = {
  ok: boolean;
  /** true when the visitor is not logged in: the UI sends them to the login page */
  needsLogin?: boolean;
  error?: "unavailable" | "out_of_stock" | "admin";
};

/** Add a product to the cart. Only logged-in customers can do this. */
export async function addToCart(productId: string, quantity = 1): Promise<CartResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, needsLogin: true };
  if (user.role === "ADMIN") return { ok: false, error: "admin" };

  const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(Number(quantity)) || 1));

  const product = await prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true, stock: true },
  });
  if (!product) return { ok: false, error: "unavailable" };
  if (product.stock < 1) return { ok: false, error: "out_of_stock" };

  const key = { userId_productId: { userId: user.id, productId: product.id } };
  const existing = await prisma.cartItem.findUnique({
    where: key,
    select: { quantity: true },
  });

  // never more than the stock (or 99) in the cart
  const next = Math.min(product.stock, MAX_QTY, (existing?.quantity ?? 0) + qty);

  await prisma.cartItem.upsert({
    where: key,
    create: { userId: user.id, productId: product.id, quantity: next },
    update: { quantity: next },
  });

  refreshCustomerPages();
  return { ok: true };
}

/** Change the quantity of a cart line (0 or less removes it). */
export async function setCartQuantity(productId: string, quantity: number) {
  const user = await getCurrentUser();
  if (!user || user.role === "ADMIN") return;

  const qty = Math.floor(Number(quantity)) || 0;

  if (qty <= 0) {
    await prisma.cartItem.deleteMany({ where: { userId: user.id, productId } });
  } else {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true },
    });
    const max = Math.max(1, Math.min(MAX_QTY, product?.stock ?? 1));
    await prisma.cartItem.updateMany({
      where: { userId: user.id, productId },
      data: { quantity: Math.min(qty, max) },
    });
  }

  refreshCustomerPages();
}

export async function removeFromCart(productId: string) {
  const user = await getCurrentUser();
  if (!user) return;

  await prisma.cartItem.deleteMany({ where: { userId: user.id, productId } });
  refreshCustomerPages();
}

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

export type OrderState =
  | {
      error?: "empty" | "stock" | "invalid" | "failed";
      fields?: Partial<Record<"shippingName" | "shippingPhone" | "shippingAddress" | "shippingCity", true>>;
    }
  | undefined;

/** Turns the logged-in user's cart into an order (prices are fixed at this moment). */
export async function placeOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  const locale = String(formData.get("locale") ?? "fr");

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/customer/checkout`)}`);
  if (user.role === "ADMIN") redirect(`/${locale}/admin/dashboard`);

  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const shipping = {
    shippingName: get("shippingName"),
    shippingPhone: get("shippingPhone"),
    shippingAddress: get("shippingAddress"),
    shippingCity: get("shippingCity"),
  };
  const notes = get("notes").slice(0, 500) || null;

  const fields: NonNullable<OrderState>["fields"] = {};
  if (shipping.shippingName.length < 2) fields.shippingName = true;
  if (!/^\+?[\d\s().-]{6,20}$/.test(shipping.shippingPhone)) fields.shippingPhone = true;
  if (shipping.shippingAddress.length < 5) fields.shippingAddress = true;
  if (shipping.shippingCity.length < 2) fields.shippingCity = true;
  if (Object.keys(fields).length > 0) return { error: "invalid", fields };

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: {
      product: {
        include: { promotions: { where: liveWhere(new Date()), select: promoSelect } },
      },
    },
  });
  if (items.length === 0) return { error: "empty" };

  let orderNumber: number;
  try {
    const order = await prisma.$transaction(async (tx) => {
      let total = 0;
      const lines: { productId: string; name: string; price: number; quantity: number }[] = [];

      for (const item of items) {
        const p = item.product;
        if (p.status !== "ACTIVE" || p.stock < item.quantity) throw new Error("STOCK");

        const unit = Math.round(bestPromotion(Number(p.price), p.promotions).finalPrice);
        total += unit * item.quantity;
        lines.push({ productId: p.id, name: p.name, price: unit, quantity: item.quantity });

        // atomic stock check + decrement (protects against two people buying the last item)
        const updated = await tx.product.updateMany({
          where: { id: p.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new Error("STOCK");
      }

      const created = await tx.order.create({
        data: {
          userId: user.id,
          total,
          currency: "XAF",
          ...shipping,
          notes,
          items: { create: lines },
        },
        select: { orderNumber: true },
      });

      await tx.cartItem.deleteMany({ where: { userId: user.id } });
      return { orderNumber: created.orderNumber, total, lines };
    });

    orderNumber = order.orderNumber;

    // Tell the shop owner (e-mail / WhatsApp). Runs after the response is sent,
    // and a failure here can never break the customer's order.
    after(() =>
      notifyNewOrder({
        orderNumber: order.orderNumber,
        total: order.total,
        currency: "XAF",
        customerName: user.name,
        ...shipping,
        notes,
        lines: order.lines,
      }),
    );
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK") return { error: "stock" };
    return { error: "failed" };
  }

  refreshCustomerPages();
  revalidatePath("/[locale]/customer/my-orders", "page");
  redirect(`/${locale}/customer/order-tracking?order=${orderNumber}`);
}

/* ------------------------------------------------------------------ */
/* My account                                                          */
/* ------------------------------------------------------------------ */

export type ProfileState = { ok?: boolean; error?: "invalid" | "login" } | undefined;

export async function updateMyName(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await getCurrentUser();
  if (!user) return { error: "login" };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "invalid" };

  await prisma.user.update({ where: { id: user.id }, data: { name } });

  revalidatePath("/", "layout"); // the name also appears in the header
  return { ok: true };
}