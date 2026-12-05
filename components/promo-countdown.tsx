"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

const TWO_HOURS = 2 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

export function PromoCountdown({
  endsAt,
  locale,
  className = "",
}: {
  endsAt: string; // ISO string (Dates can't be passed to client components as-is)
  locale: string;
  className?: string;
}) {
  const router = useRouter();
  const end = new Date(endsAt).getTime();
  // null until mounted, so server and client render the same HTML
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const r = end - Date.now();
      setRemaining(r);
      if (r <= 0) {
        clearInterval(interval);
        router.refresh(); // promotion is over: reload so it disappears
      }
    };
    const interval = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(interval);
      clearTimeout(first);
    };
  }, [end, router]);

  if (remaining === null || remaining <= 0 || remaining > TWO_HOURS) return null;

  const total = Math.floor(remaining / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  const label = locale === "ar" ? "ينتهي خلال" : "Se termine dans";

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 text-xs font-bold text-white ${className}`}
    >
      <Timer size={14} />
      <span>{label}</span>
      <span dir="ltr" className="tabular-nums">
        {pad(h)}:{pad(m)}:{pad(s)}
      </span>
    </div>
  );
}