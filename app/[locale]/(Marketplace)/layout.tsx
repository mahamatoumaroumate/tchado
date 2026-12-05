import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";


export default async function MarketplaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <>
      <Suspense
        fallback={
          <header className="border-b border-gray-100 bg-white">
            <div className="mx-auto flex max-w-7xl items-center px-4 py-4 lg:px-8">
              <Link href={`/${locale}`} className="text-2xl font-black text-[#123B46]">
                TCHADO<span className="text-[#E9A83A]">.</span>
              </Link>
            </div>
          </header>
        }
      >
        <SiteHeader locale={locale} />
      </Suspense>
      {children}
    </>
  );
}