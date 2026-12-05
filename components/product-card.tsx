import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { FavoriteButton } from "@/components/favorite-button";
import { bestPromotion, formatPrice, type PromoLike } from "@/lib/pricing";

type Props = {
  product: {
    id: string;
    name: string;
    price: number;
    imageUrl: string | null;
    promotions: PromoLike[];
  };
  categoryLabel: string;
  badgeLabel: string;
  index: number;
  locale: string;
  isFavorited: boolean;
};

export function ProductCard({
  product,
  categoryLabel,
  badgeLabel,
  index,
  locale,
  isFavorited,
}: Props) {
  const price = Number(product.price);
  const { finalPrice, hasDiscount, percentOff } = bestPromotion(
    price,
    product.promotions
  );

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <FavoriteButton
        productId={product.id}
        initialFavorited={isFavorited}
        locale={locale}
      />

      <Link href={`/${locale}/products/${product.id}`} className="block">
        <div
          className={`relative flex aspect-square items-center justify-center overflow-hidden ${
            index % 2 === 0 ? "bg-[#F6F2E9]" : "bg-[#EDF3F2]"
          }`}
        >
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <ShoppingBag
              size={65}
              strokeWidth={1}
              className="text-[#123B46]/35 transition group-hover:scale-110"
            />
          )}

          <span className="absolute start-3 top-3 rounded-full bg-white px-3 py-1 text-[10px] font-bold text-[#123B46] shadow-sm">
            {badgeLabel}
          </span>

          {hasDiscount && (
            <span className="absolute bottom-3 start-3 rounded-full bg-[#E85D3F] px-3 py-1 text-xs font-black text-white">
              -{percentOff}%
            </span>
          )}
        </div>

        <div className="p-4">
          <p className="mb-2 truncate text-xs font-medium text-gray-400">
            {categoryLabel}
          </p>

          <h3 className="line-clamp-2 min-h-10 text-sm font-bold text-[#252B2D] transition group-hover:text-[#E85D3F]">
            {product.name}
          </h3>

          <div className="mt-3 flex flex-wrap items-baseline gap-2">
            <p
              className={`text-lg font-black ${
                hasDiscount ? "text-[#E85D3F]" : "text-[#123B46]"
              }`}
            >
              {formatPrice(finalPrice, locale)}
            </p>
            {hasDiscount && (
              <p className="text-sm text-gray-400 line-through">
                {formatPrice(price, locale)}
              </p>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}