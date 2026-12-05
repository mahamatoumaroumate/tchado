import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { DeleteButton } from "./DeleteButton";
import { Suspense } from "react";
import { connection } from "next/server";
import { Prisma } from "@/src/generated/prisma/client";

const PAGE_SIZE = 20;

function buildHref(
  locale: string,
  params: Record<string, string | undefined>,
) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  const qs = sp.toString();
  const base = `/${locale}/admin/customers`;
  return qs ? `${base}?${qs}` : base;
}

type SearchParams = Promise<{ q?: string; page?: string; verified?: string }>;
type Params = Promise<{ locale: string }>;

export default function AdminCustomersPage(props: {
  searchParams: SearchParams;
  params: Params;
}) {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <CustomersContent
        searchParams={props.searchParams}
        params={props.params}
      />
    </Suspense>
  );
}

async function CustomersContent({
  searchParams,
  params,
}: {
  searchParams: SearchParams;
  params: Params;
}) {
  await connection(); // marks this as request-time rendering, so new Date() is allowed

  const { locale } = await params;
  const { q = "", page = "1", verified } = await searchParams;
  const currentPage = Math.max(1, Number(page) || 1);
  const listHref = `/${locale}/admin/customers`;

  const where: Prisma.UserWhereInput = {
    role: "BUYER",
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(verified === "yes" && { emailVerified: true }),
    ...(verified === "no" && { emailVerified: false }),
  };

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [customers, filteredCount, totalCustomers, verifiedCustomers, newThisMonth] =
    await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (currentPage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: { _count: { select: { favorites: true, orders: true } } },
      }),
      prisma.user.count({ where }),
      prisma.user.count({ where: { role: "BUYER" } }),
      prisma.user.count({ where: { role: "BUYER", emailVerified: true } }),
      prisma.user.count({
        where: { role: "BUYER", createdAt: { gte: startOfMonth } },
      }),
    ]);

  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const dateFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

  const stats = [
    { label: "Total customers", value: totalCustomers },
    { label: "Verified emails", value: verifiedCustomers },
    { label: "New this month", value: newThisMonth },
  ];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Customers</h1>
        <p className="text-sm text-neutral-500">
          Everyone registered with the BUYER role.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border p-4">
            <p className="text-sm text-neutral-500">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters (plain GET form, no client JS needed) */}
      <form className="flex flex-wrap gap-2" action={listHref}>
        <input
          name="q"
          defaultValue={q}
          placeholder="Search name or email…"
          className="w-full max-w-xs rounded-lg border px-3 py-2 text-sm"
        />
        <select
          name="verified"
          defaultValue={verified ?? ""}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">All</option>
          <option value="yes">Verified</option>
          <option value="no">Unverified</option>
        </select>
        <button className="rounded-lg bg-black px-4 py-2 text-sm text-white">
          Filter
        </button>
        {(q || verified) && (
          <Link
            href={listHref}
            className="px-2 py-2 text-sm text-neutral-500 underline"
          >
            Reset
          </Link>
        )}
      </form>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-neutral-500">
            <tr>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Email status</th>
              <th className="px-4 py-3 font-medium">Orders</th>
              <th className="px-4 py-3 font-medium">Favorites</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {customers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                  No customers found.
                </td>
              </tr>
            )}
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.image}
                        alt=""
                        className="size-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex size-9 items-center justify-center rounded-full bg-neutral-200 text-xs font-medium">
                        {c.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-neutral-500">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      c.emailVerified
                        ? "bg-green-100 text-green-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {c.emailVerified ? "Verified" : "Unverified"}
                  </span>
                </td>
                <td className="px-4 py-3">{c._count.orders}</td>
                <td className="px-4 py-3">{c._count.favorites}</td>
                <td className="px-4 py-3 text-neutral-500">
                  {dateFmt.format(c.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-start justify-end gap-2">
                    <Link
                      href={`${listHref}/${c.id}/edit`}
                      className="rounded-lg border px-3 py-1.5"
                    >
                      Edit
                    </Link>
                    <DeleteButton id={c.id} name={c.name} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <p className="text-neutral-500">
          Page {currentPage} of {totalPages} · {filteredCount} result
          {filteredCount === 1 ? "" : "s"}
        </p>
        <div className="flex gap-2">
          {currentPage > 1 && (
            <Link
              href={buildHref(locale, {
                q,
                verified,
                page: String(currentPage - 1),
              })}
              className="rounded-lg border px-3 py-1.5"
            >
              Previous
            </Link>
          )}
          {currentPage < totalPages && (
            <Link
              href={buildHref(locale, {
                q,
                verified,
                page: String(currentPage + 1),
              })}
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