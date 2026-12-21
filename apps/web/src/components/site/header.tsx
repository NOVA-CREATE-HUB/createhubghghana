import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { BrandMark } from "./brand-mark";
import { MobileMenu } from "./mobile-menu";
import { MenuLinks, NavLinks } from "./nav-links";
import { getNavigation, getSettings } from "./site-data";

export async function Header() {
  const [nav, settings] = await Promise.all([getNavigation(), getSettings()]);
  return (
    <header className="relative border-b border-line bg-paper">
      <div className="mx-auto flex min-h-18 max-w-(--page-max) items-center gap-(--space-s) px-(--space-page) py-2.5">
        <Link href="/" className="mr-auto flex min-h-11 items-center gap-2.5 rounded-control">
          <BrandMark />
          <span className="font-display text-[1.375rem] leading-none font-semibold max-sm:sr-only">
            {settings.orgName}
          </span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks links={nav.header} />
        </nav>

        <ButtonLink href={nav.cta.href} className="min-h-11 rounded-[8px] px-[18px] text-[0.9375rem] whitespace-nowrap lg:ml-(--space-xs)">
          {nav.cta.label}
        </ButtonLink>

        <MobileMenu>
          <MenuLinks links={nav.header} />
        </MobileMenu>
      </div>
    </header>
  );
}
