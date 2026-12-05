"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

function SignOutButtonInner() {
  const { locale } = useParams<{ locale: string }>();
  const router = useRouter();

  return (
    <button
      onClick={async () => {
        await authClient.signOut();
        router.push(`/${locale}/login`);
        router.refresh();
      }}
      className="text-sm text-gray-600 hover:underline"
    >
      Sign out
    </button>
  );
}

/* useParams() is runtime data, so it must sit inside <Suspense>
   for the surrounding page to be prerendered. */
export function SignOutButton() {
  return (
    <Suspense
      fallback={
        <span
          aria-hidden
          className="inline-block h-5 w-16 animate-pulse rounded bg-gray-200"
        />
      }
    >
      <SignOutButtonInner />
    </Suspense>
  );
}
