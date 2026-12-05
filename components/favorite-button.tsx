"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";

import { toggleFavorite } from "@/app/[locale]/favorites";

export function FavoriteButton({
  productId,
  initialFavorited,
  locale,
}: {
  productId: string;
  initialFavorited: boolean;
  locale: string;
}) {
  const router = useRouter();
 const [favorited, setFavorited] = useState(initialFavorited);
const [pending, startTransition] = useTransition();

// NEW: if the server sends a different value (e.g. after navigating back), adopt it
const [prevInitial, setPrevInitial] = useState(initialFavorited);
if (initialFavorited !== prevInitial) {
  setPrevInitial(initialFavorited);
  setFavorited(initialFavorited);
}

  const onClick = () => {
    const previous = favorited;
    setFavorited(!previous); // optimistic update

    startTransition(async () => {
      const result = await toggleFavorite(productId);

      if (!result.ok) {
        setFavorited(previous); // roll back
        router.push(`/${locale}/login?next=${encodeURIComponent(`/${locale}`)}`);
        return;
      }
      setFavorited(result.favorited);
    });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={favorited}
      aria-label={locale === "ar" ? "أضف إلى المفضلة" : "Ajouter aux favoris"}
      className="absolute end-3 top-3 z-10 rounded-full bg-white p-2 shadow-sm transition hover:scale-110 disabled:opacity-70"
    >
      <Heart
        size={18}
        className={favorited ? "fill-[#E85D3F] text-[#E85D3F]" : "text-[#123B46]"}
      />
    </button>
  );
}