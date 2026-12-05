"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";

import { FavoriteButton } from "@/components/favorite-button";

type Props = {
  images: string[];
  name: string;
  productId: string;
  initialFavorited: boolean;
  locale: string;
};

export function ProductGallery({
  images,
  name,
  productId,
  initialFavorited,
  locale,
}: Props) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div>
      {/* Main image */}
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-[#F6F2E9]">
        <FavoriteButton
          productId={productId}
          initialFavorited={initialFavorited}
          locale={locale}
        />

        {current ? (
          <img
            key={current}
            src={current}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <ShoppingBag size={90} strokeWidth={1} className="text-[#123B46]/35" />
        )}
      </div>

      {/* Thumbnails (only when there is more than one image) */}
      {images.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
          {images.map((url, i) => (
            <button
              key={url}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`${name} ${i + 1}`}
              aria-current={i === active}
              className={`aspect-square overflow-hidden rounded-xl border-2 bg-[#F6F2E9] transition ${
                i === active
                  ? "border-[#123B46]"
                  : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={url}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}