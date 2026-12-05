import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { getCurrentUser } from "@/lib/session";
import { SettingsForm } from "@/components/settings-form";

type Props = {
  params: Promise<{ locale: string }>;
};

/* Page entry: reads no runtime data, so it can be prerendered.
   The dynamic part streams in inside <Suspense>. */
export default function AccountPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F8F8F5]">
          <span className="text-2xl font-black text-[#123B46]">
            TCHADO<span className="text-[#E9A83A]">.</span>
          </span>
        </main>
      }
    >
      <AccountContent params={params} />
    </Suspense>
  );
}

async function AccountContent({ params }: Props) {
  const { locale } = await params;
  await connection();

  const user = await getCurrentUser();
  if (!user) {
    redirect(
      `/${locale}/login?next=${encodeURIComponent(`/${locale}/account`)}`,
    );
  }

  return (
    <SettingsForm
      locale={locale}
      user={{
        name: user.name,
        email: user.email,
        image: user.image ?? null,
        emailVerified: user.emailVerified,
      }}
    />
  );
}