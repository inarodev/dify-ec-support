"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StaffNavLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const isActive = usePathname().startsWith(href);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "block border-b-2 border-transparent px-1 py-3 text-sm font-medium text-muted-foreground hover:text-foreground",
        isActive && "border-brand text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
