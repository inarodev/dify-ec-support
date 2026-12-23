"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 今いるページのタブに印を付ける（usePathnameはブラウザ側でしか使えないので、この部品だけClient Componentにする）
export function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const active = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`border-b-2 px-1 py-3 text-sm font-medium ${
        active
          ? "border-selvedge text-ink"
          : "border-transparent text-ink-soft hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}
