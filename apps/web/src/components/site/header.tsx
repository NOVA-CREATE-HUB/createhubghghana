import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { BrandMark } from "./brand-mark";
import { MobileMenu } from "./mobile-menu";
import { MenuLinks, NavLinks } from "./nav-links";
import { headerCta, primaryNav, siteSettings } from "./navigation";

export function Header() {
  return (
    <header className="relative border-b border-line bg-paper">
      <div className="mx-auto flex min-h-18 max-w-(--page-max) items-center gap-(--space-s) px-(--space-page) py-2.5">
        <Link
          href="/"
          className="mr-auto flex min-h-11 items-center gap-2.5 rounded-control"
        >
          <BrandMark />
          <span className="font-display text-step-1 leading-none font-bold tracking-[-0.01em] max-sm:sr-only">
            {siteSettings.orgName}
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks links={primaryNav} />
        </nav>

        <ButtonLink href={headerCta.href} variant="join" className="whitespace-nowrap lg:ml-(--space-xs)">
          {headerCta.label}
        </ButtonLink>

        <MobileMenu>
          <MenuLinks links={primaryNav} />
        </MobileMenu>
      </div>
    </header>
  );
}
