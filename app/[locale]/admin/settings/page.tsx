import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "../require-admin";
import { EmailForm } from "./email-form";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading…</p>}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  await connection();
  const session = await requireAdmin();

  const [activeSessions, products, categories, admins] = await Promise.all([
    prisma.session.count({
      where: { userId: session.user.id, expiresAt: { gt: new Date() } },
    }),
    prisma.product.count(),
    prisma.category.count(),
    prisma.user.count({ where: { role: "ADMIN" } }),
  ]);

  const overview = [
    { label: "Products", value: products },
    { label: "Categories", value: categories },
    { label: "Admins", value: admins },
    { label: "Your active sessions", value: activeSessions },
  ];

  return (
    <div className="max-w-3xl space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-neutral-500">
          Manage your admin account and security.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-4">
        {overview.map((o) => (
          <div key={o.label} className="rounded-xl border p-4">
            <p className="text-xs text-neutral-500">{o.label}</p>
            <p className="mt-1 text-xl font-semibold">{o.value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border p-6">
        <h2 className="mb-4 text-lg font-medium">Profile</h2>
        <ProfileForm
          name={session.user.name}
          image={session.user.image ?? null}
        />
      </section>

      <section className="rounded-xl border p-6">
        <h2 className="mb-1 text-lg font-medium">Email</h2>
        <p className="mb-4 text-sm text-neutral-500">
          Current email: {session.user.email}
        </p>
        <EmailForm currentEmail={session.user.email} />
      </section>

      <section className="rounded-xl border p-6">
        <h2 className="mb-4 text-lg font-medium">Password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
