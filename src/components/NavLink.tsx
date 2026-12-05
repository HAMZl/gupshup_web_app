"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({ href, label, icon, badge }: { href: string; label: string; icon: ReactNode; badge?: string }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      aria-current={active ? "page" : undefined}
      className={`relative rounded-full p-2.5 transition-colors hover:bg-surface-2 ${active ? "text-brand" : "text-muted hover:text-fg"}`}
    >
      {icon}
      {badge && (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-brand px-1 text-center text-[11px] font-bold leading-5 text-brand-fg"
        >
          {badge}
        </span>
      )}
    </Link>
  );
}
