"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Small dropdown used by the site header.
 * - closes when you click outside, press Escape, or navigate to another page
 * - the panel content is passed as children (can be server-rendered)
 */
export function HeaderMenu({
  label,
  trigger,
  triggerClassName,
  panelClassName,
  className = "",
  children,
}: {
  label: string;
  trigger: React.ReactNode;
  triggerClassName: string;
  panelClassName: string;
  className?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // remember on which page it was opened: it is "closed" as soon as the path changes
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpenedAt(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenedAt(null);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpenedAt(open ? null : pathname)}
        className={triggerClassName}
      >
        {trigger}
      </button>

      {open && (
        <div
          className={`absolute end-0 top-full z-50 mt-2 ${panelClassName}`}
          // a click on any link inside also closes the menu (even to the same page)
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpenedAt(null);
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}