"use client";

import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

export function AdminNav() {
  const { locale } = useParams<{ locale: string }>();
  const pathname = usePathname();
  const isDashboard = pathname.endsWith("/admin/dashboard");

  return (
    <div className="flex justify-between border-b bg-white px-6 py-3">
      <Button render={<Link href={`/${locale}`} />} nativeButton={false}>
        Home
      </Button>

      {!isDashboard && (
        <Button
          variant="outline"
          render={<Link href={`/${locale}/admin/dashboard`} />}
          nativeButton={false}
        >
          Dashboard
        </Button>
      )}

      <SignOutButton />
    </div>
  );
}