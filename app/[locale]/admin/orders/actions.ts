"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "../require-admin";
import { OrderStatus } from "@/src/generated/prisma/enums";

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  await requireAdmin();

  if (!Object.values(OrderStatus).includes(status)) {
    throw new Error("Invalid status");
  }

  await prisma.order.update({ where: { id: orderId }, data: { status } });
  revalidatePath("/admin/orders");
}
