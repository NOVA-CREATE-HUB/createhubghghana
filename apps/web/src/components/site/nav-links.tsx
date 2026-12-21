"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui/cx";
import type { NavItem } from "./navigation";

function matches(pathname: string, href: string) {
  const path = href.split("#")[0];
  if (!path || path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}

/** A section is current if its own link or any of its children match. */
function isCurrent(pathname: string, item: NavItem) {
  return matches(pathname, item.href) || item.children.some((c) => matches(pathname, c.href));
}

/** Desktop navigation. The current section gets a filled node and aria-current. */
export function NavLinks({ links }: { links: NavItem[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <ul className="flex items-center gap-x-0.5 xl:gap-x-2">
      {links.map((l) => {
        const current = isCurrent(pathname, l);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={current ? "page" : undefined}
              className={cx(
                "group relative inline-flex min-h-11 items-center rounded-control px-3 text-[0.9875rem] whitespace-nowrap transition-colors xl:px-3.5",
                current ? "font-semibold text-night" : "font-medium text-[#3D3A57] hover:text-night",
              )}
            >
              {l.label}
              <span
                aria-hidden="true"
                className={cx(
                  "absolute right-3 bottom-0.5 left-3 h-[3px] origin-left rounded-[3px] transition-[scale,background-color] duration-(--dur-quick) ease-(--ease-out) xl:right-3.5 xl:left-3.5",
                  current ? "scale-x-100 bg-teal" : "scale-x-0 bg-sika group-hover:scale-x-100",
                )}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Mobile menu list: same links, bigger targets, children indented. */
export function MenuLinks({ links }: { links: NavItem[] }) {
  const pathname = usePathname() ?? "/";
  return (
    <ul className="flex flex-col">
      {links.map((l) => {
        const current = isCurrent(pathname, l);
        const children = l.children.filter((c) => c.href !== l.href);
        return (
          <li key={l.href} className="border-b border-line last:border-b-0">
            <Link
              href={l.href}
              aria-current={current ? "page" : undefined}
              className="flex min-h-14 items-center justify-between gap-4 py-2 font-display text-step-1 font-semibold"
            >
              {l.label}
              {current ? (
                <span className="flex items-center gap-2 font-body text-step--1 font-semibold text-teal-ink">
                  <span aria-hidden="true" className="size-2 rounded-node bg-teal-ink" />
                  You are here
                </span>
              ) : null}
            </Link>
            {children.length ? (
              <ul className="-mt-1 mb-2 flex flex-wrap gap-x-(--space-m) border-l-2 border-teal pl-(--space-s)">
                {children.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href} className="inline-flex min-h-11 items-center font-semibold underline-offset-[0.2em] hover:underline">
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
