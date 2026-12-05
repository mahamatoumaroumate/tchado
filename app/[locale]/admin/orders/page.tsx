import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { StatusSelect } from "./status-select";
import { OrderStatus } from "@/src/generated/prisma/enums";
import { Prisma } from "@/src/generated/prisma/client";
import { Suspense } from "react";

const PAGE_SIZE = 20;

type SearchParams = Promise<{ status?: string; q?: string; page?: string }>;

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function buildHref(params: Record<string, string | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  const qs = sp.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

export default function AdminOrdersPage(props: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <OrdersContent searchParams={props.searchParams} />
    </Suspense>
  );
}

export async function OrdersContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { status, q = "", page = "1" } = await searchParams;
  const currentPage = Math.max(1, Number(page) || 1);
  const activeStatus = Object.values(OrderStatus).includes(status as OrderStatus)
    ? (status as OrderStatus)
    : undefined;

  const orderNumber = /^#?\d+$/.test(q.trim()) ? Number(q.replace("#", "")) : null;

  const where: Prisma.OrderWhereInput = {
    ...(activeStatus && { status: activeStatus }),
    ...(q && {
      OR: [
        ...(orderNumber !== null ? [{ orderNumber }] : []),
        { shippingName: { contains: q, mode: "insensitive" as const } },
        { user: { email: { contains: q, mode: "insensitive" as const } } },
      ],
    }),
  };

  const [orders, filteredCount, grouped] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        user: { select: { name: true, email: true } },
        items: { select: { name: true, quantity: true } },
      },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = Object.fromEntries(
    grouped.map((g) => [g.status, g._count._all])
  ) as Partial<Record<OrderStatus, number>>;
  const allCount = grouped.reduce((n, g) => n + g._count._all, 0);

  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const dateFmt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const tabs: { label: string; value?: OrderStatus; count: number }[] = [
    { label: "All", count: allCount },
    ...Object.values(OrderStatus).map((s) => ({
      label: s.charAt(0) + s.slice(1).toLowerCase(),
      value: s,
      count: counts[s] ?? 0,
    })),
  ];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Orders</h1>
        <p className="text-sm text-neutral-500">
          Track and update customer orders.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const active = t.value === activeStatus;
          return (
            <Link
              key={t.label}
              href={buildHref({ status: t.value, q })}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                active ? "bg-black text-white" : "hover:bg-neutral-50"
              }`}
            >
              {t.label} <span className="opacity-60">{t.count}</span>
            </Link>
          );
        })}
      </div>

      <form action="/admin/orders" className="flex gap-2">
        {activeStatus && <input type="hidden" name="status" value={activeStatus} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Order #, customer name or email…"
          className="w-full max-w-sm rounded-lg border px-3 py-2 text-sm"
        />
        <button className="rounded-lg bg-black px-4 py-2 text-sm text-white">
          Search
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Items</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Placed</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                  No orders found.
                </td>
              </tr>
            )}
            {orders.map((o) => {
              const itemCount = o.items.reduce((n, i) => n + i.quantity, 0);
              return (
                <tr key={o.id} className="align-top">
                  <td className="px-4 py-3 font-medium">#{o.orderNumber}</td>
                  <td className="px-4 py-3">
                    <p>{o.shippingName}</p>
                    <p className="text-neutral-500">{o.user.email}</p>
                    <p className="text-neutral-500">
                      {o.shippingPhone} · {o.shippingCity}
                    </p>
                  </td>
                  <td
                    className="px-4 py-3"
                    title={o.items.map((i) => `${i.quantity}× ${i.name}`).join("\n")}
                  >
                    {itemCount} item{itemCount === 1 ? "" : "s"}
                    <p className="max-w-[200px] truncate text-neutral-500">
                      {o.items.map((i) => i.name).join(", ")}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {formatMoney(o.total, o.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusSelect orderId={o.id} status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-neutral-500">
                    {dateFmt.format(o.createdAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <p className="text-neutral-500">
          Page {currentPage} of {totalPages} · {filteredCount} order
          {filteredCount === 1 ? "" : "s"}
        </p>
        <div className="flex gap-2">
          {currentPage > 1 && (
            <Link
              href={buildHref({ status: activeStatus, q, page: String(currentPage - 1) })}
              className="rounded-lg border px-3 py-1.5"
            >
              Previous
            </Link>
          )}
          {currentPage < totalPages && (
            <Link
              href={buildHref({ status: activeStatus, q, page: String(currentPage + 1) })}
              className="rounded-lg border px-3 py-1.5"
            >
              Next
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
