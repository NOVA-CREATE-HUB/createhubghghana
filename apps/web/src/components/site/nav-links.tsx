"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui/cx";
import type { NavLink } from "./navigation";

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop navigation. The current section gets a filled node and aria-current. */
export function NavLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <ul className="flex items-center gap-x-1 xl:gap-x-2">
      {links.map((l) => {
        const current = isCurrent(pathname, l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={current ? "page" : undefined}
              className={cx(
                "relative inline-flex min-h-11 items-center rounded-control px-2.5 text-step-0 font-semibold whitespace-nowrap",
                "decoration-2 underline-offset-[0.35em] hover:underline",
                "after:absolute after:bottom-0.5 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rounded-node after:bg-teal-ink",
                current ? "after:block" : "after:hidden",
              )}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Mobile menu list: same links, bigger targets. */
export function MenuLinks({ links }: { links: NavLink[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <ul className="flex flex-col">
      {links.map((l) => {
        const current = isCurrent(pathname, l.href);
        return (
          <li key={l.href} className="border-b border-line last:border-b-0">
            <Link
              href={l.href}
              aria-current={current ? "page" : undefined}
              className="flex min-h-14 items-center justify-between gap-4 py-2 font-display text-step-2 font-bold"
            >
              {l.label}
              {current ? (
                <span className="flex items-center gap-2 font-body text-step--1 font-semibold text-teal-ink">
                  <span aria-hidden="true" className="size-2 rounded-node bg-teal-ink" />
                  You are here
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
