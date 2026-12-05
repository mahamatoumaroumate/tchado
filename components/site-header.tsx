import Link from "next/link";
import {
  CreditCard,
  LayoutDashboard,
  Menu,
  Package,
  Search,
  ShoppingCart,
  Truck,
  UserRound,
} from "lucide-react";

import { getCurrentUser } from "@/lib/session";
import { HeaderMenu } from "./header-menu";
import { LanguageLinks } from "./language-links";

const getInitial = (name?: string | null) =>
  Array.from(name?.trim().split(/\s+/)[0] ?? "")[0]?.toUpperCase() ?? "?";

const rowCls =
  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#123B46] hover:bg-gray-50";

export async function SiteHeader({ locale }: { locale: string }) {
  const isArabic = locale === "ar";
  const user = await getCurrentUser();
  const isAdmin = user?.role === "ADMIN";

  const t = isArabic
    ? {
        announcement: "مرحباً بكم في سوقنا الإلكتروني",
        search: "ابحث عن المنتجات التي تريدها...",
        dashboard: "لوحة التحكم",
        login: "تسجيل الدخول",
        cart: "السلة",
        checkout: "إتمام الطلب",
        myAccount: "حسابي",
        myOrders: "طلباتي",
        tracking: "تتبع الطلب",
        menu: "القائمة",
      }
    : {
        announcement: "Bienvenue sur le marché de tous les Tchadiens 🇹🇩",
        search: "Rechercher un produit, une marque...",
        dashboard: "Tableau de bord",
        login: "Connexion",
        cart: "Panier",
        checkout: "Passer la commande",
        myAccount: "Mon compte",
        myOrders: "Mes commandes",
        tracking: "Suivi de commande",
        menu: "Menu",
      };

  // ---- Customer pages (only shown to a logged-in, non-admin user) ----
  // Folder names must match: customer/cart, customer/checkout,
  // customer/my-account, customer/my-orders, customer/order-tracking
  const base = `/${locale}/customer`;
  const cartHref = `${base}/cart`;
  const customerLinks = [
    { href: `${base}/my-account`, icon: UserRound, label: t.myAccount },
    { href: `${base}/my-orders`, icon: Package, label: t.myOrders },
    { href: `${base}/order-tracking`, icon: Truck, label: t.tracking },
    { href: `${base}/checkout`, icon: CreditCard, label: t.checkout },
  ];

  const showCustomerLinks = !!user && !isAdmin;

  const avatar = user?.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={user.image}
      alt={user.name}
      referrerPolicy="no-referrer"
      className="h-full w-full object-cover"
    />
  ) : (
    getInitial(user?.name)
  );

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-[#123B46] px-4 py-2.5 text-center text-xs font-medium text-white sm:text-sm">
        {t.announcement}
      </div>

      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 lg:px-8">
          <Link href={`/${locale}`} className="shrink-0">
            <span className="text-2xl font-black tracking-tight text-[#123B46]">
              TCHADO<span className="text-[#E9A83A]">.</span>
            </span>
            <span className="block text-[10px] font-medium text-gray-500">
              Tout est là !
            </span>
          </Link>

          {/* Search */}
          {/* <div className="hidden flex-1 md:block">
            <div className="flex items-center rounded-xl border border-gray-200 bg-[#F8F8F5] px-4 py-3">
              <Search className="h-5 w-5 text-gray-400" />
              <input
                type="search"
                placeholder={t.search}
                className="w-full bg-transparent px-3 text-sm outline-none"
              />
            </div>
          </div> */}

          {/* Actions */}
          <div className="ms-auto flex items-center gap-3">
            {/* ===== Normal view (wider than 430px) ===== */}
            <div className="flex items-center gap-3 max-[430px]:hidden">
              <LanguageLinks locale={locale} />

              {isAdmin && (
                <Link
                  href={`/${locale}/admin/dashboard`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E9A83A] px-4 py-2.5 text-sm font-bold text-[#123B46] transition hover:bg-[#F2BC60]"
                >
                  <LayoutDashboard size={18} />
                  <span className="hidden sm:inline">{t.dashboard}</span>
                </Link>
              )}

              {!user && (
                <Link
                  href={`/${locale}/login`}
                  aria-label={t.login}
                  className="rounded-xl p-2 text-gray-600 hover:bg-gray-100"
                >
                  <UserRound size={21} />
                </Link>
              )}

              {/* Admin: avatar goes straight to the account page */}
              {user && isAdmin && (
                <Link
                  href={`/${locale}/account`}
                  aria-label={user.name}
                  title={user.name}
                  className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E9A83A] text-sm font-black text-[#123B46] transition hover:ring-2 hover:ring-[#123B46]/20"
                >
                  {avatar}
                </Link>
              )}

            </div>

            {/* ===== Menu button =====
                Customers: shown on every screen size (replaces the cart icon).
                Everyone else: phones only (430px and narrower). */}
            <HeaderMenu
              className={showCustomerLinks ? "" : "hidden max-[430px]:block"}
              label={t.menu}
              trigger={<Menu size={20} />}
              triggerClassName="flex h-10 w-10 items-center justify-center rounded-xl bg-[#123B46] text-white"
              panelClassName="w-64 max-h-[75vh] space-y-1 overflow-y-auto rounded-2xl border border-gray-100 bg-white p-2 shadow-lg"
            >
              <div className="flex gap-2 px-2 py-2 min-[431px]:hidden">
                <LanguageLinks locale={locale} variant="pill" />
              </div>

              {isAdmin && (
                <Link
                  href={`/${locale}/admin/dashboard`}
                  className="flex items-center gap-3 rounded-xl bg-[#E9A83A] px-3 py-2.5 text-sm font-bold text-[#123B46]"
                >
                  <LayoutDashboard size={18} />
                  {t.dashboard}
                </Link>
              )}

              {/* Not logged in: only the login link (no cart) */}
              {!user && (
                <Link href={`/${locale}/login`} className={rowCls}>
                  <UserRound size={20} />
                  {t.login}
                </Link>
              )}

              {/* Admin: link to the account page */}
              {user && isAdmin && (
                <Link href={`/${locale}/account`} className={rowCls}>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E9A83A] text-xs font-black">
                    {avatar}
                  </span>
                  <span className="truncate">{user.name}</span>
                </Link>
              )}

              {/* Customer: name + all customer pages */}
              {showCustomerLinks && (
                <>
                  <div className="flex items-center gap-3 border-t border-gray-100 px-3 pb-1 pt-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E9A83A] text-xs font-black text-[#123B46]">
                      {avatar}
                    </span>
                    <span className="truncate text-sm font-bold text-[#123B46]">
                      {user.name}
                    </span>
                  </div>

                  <Link href={cartHref} className={rowCls}>
                    <ShoppingCart size={20} />
                    {t.cart}
                  </Link>
                  {customerLinks.map((item) => (
                    <Link key={item.href} href={item.href} className={rowCls}>
                      <item.icon size={20} />
                      {item.label}
                    </Link>
                  ))}
                </>
              )}
            </HeaderMenu>
          </div>
        </div>
      </header>
    </>
  );
}