import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/session";

/**
 * For customer pages: returns the logged-in customer, otherwise redirects.
 * - not logged in  -> login page (with ?next= so the user can come back)
 * - admin          -> admin dashboard (admins don't shop)
 */
export async function requireCustomer(locale: string, nextPath: string) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/${locale}/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (user.role === "ADMIN") {
    redirect(`/${locale}/admin/dashboard`);
  }

  return user;
}
