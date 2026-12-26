"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";

/**
 * "My classes" and "Account" in the classes bar. The dark, bold one says where
 * you are: Account on its own page, My classes everywhere else in the area.
 */
export function ClassBarLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const path = usePathname();
  const here = (path === "/app/classes/account") === href.endsWith("/account");
  return (
    <Link href={href} aria-current={path === href ? "page" : undefined}
      className={`${className} ${here ? "font-semibold text-ink-deep" : "font-medium text-ink-soft"}`}>
      {children}
    </Link>
  );
}
