"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function LanguageLinks({
  locale,
  variant = "inline",
}: {
  locale: string;
  variant?: "inline" | "pill";
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isArabic = locale === "ar";

  // /fr/products?page=2  ->  /ar/products?page=2
  const hrefFor = (target: string) => {
    const parts = pathname.split("/");
    parts[1] = target;
    const qs = searchParams.toString();
    return parts.join("/") + (qs ? `?${qs}` : "");
  };

  const items = [
    { code: "fr", label: "FR", active: !isArabic },
    { code: "ar", label: "عربي", active: isArabic },
  ];

  return (
    <>
      {items.map((item) => (
        <Link
          key={item.code}
          href={hrefFor(item.code)}
          className={
            variant === "pill"
              ? `flex-1 rounded-lg px-3 py-2 text-center text-sm font-semibold ${
                  item.active ? "bg-[#F6F2E9] text-[#123B46]" : "text-gray-400"
                }`
              : `text-sm font-semibold ${
                  item.active ? "text-[#123B46]" : "text-gray-400"
                }`
          }
        >
          {item.label}
        </Link>
      ))}
    </>
  );
}