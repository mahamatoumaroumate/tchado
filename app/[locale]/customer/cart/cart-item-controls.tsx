"use client";

import { useTransition } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";

import { removeFromCart, setCartQuantity } from "@/lib/customer-actions";

export function CartItemControls({
  productId,
  quantity,
  stock,
  removeLabel,
}: {
  productId: string;
  quantity: number;
  stock: number;
  removeLabel: string;
}) {
  const [pending, start] = useTransition();
  const max = Math.max(1, Math.min(99, stock));

  return (
    <div className="flex items-center gap-2">
      <div className="inline-flex items-center rounded-xl border border-gray-200 bg-white">
        <button
          type="button"
          aria-label="-"
          disabled={pending || quantity <= 1}
          onClick={() => start(() => setCartQuantity(productId, quantity - 1))}
          className="flex h-9 w-9 items-center justify-center rounded-s-xl text-[#123B46] hover:bg-gray-50 disabled:opacity-40 max-[430px]:h-8 max-[430px]:w-8"
        >
          <Minus size={16} />
        </button>

        <span className="min-w-8 text-center text-sm font-bold text-[#123B46]">{quantity}</span>

        <button
          type="button"
          aria-label="+"
          disabled={pending || quantity >= max}
          onClick={() => start(() => setCartQuantity(productId, quantity + 1))}
          className="flex h-9 w-9 items-center justify-center rounded-e-xl text-[#123B46] hover:bg-gray-50 disabled:opacity-40 max-[430px]:h-8 max-[430px]:w-8"
        >
          <Plus size={16} />
        </button>
      </div>

      <button
        type="button"
        aria-label={removeLabel}
        title={removeLabel}
        disabled={pending}
        onClick={() => start(() => removeFromCart(productId))}
        className="flex h-9 w-9 items-center justify-center rounded-xl text-red-500 hover:bg-red-50 disabled:opacity-40 max-[430px]:h-8 max-[430px]:w-8"
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}
