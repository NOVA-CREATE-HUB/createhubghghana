import Link from "next/link";
import { Container } from "@/components/ui/container";
import { NodeMark } from "@/components/ui/node-mark";
import { BrandMark } from "./brand-mark";
import { footerNav, siteSettings } from "./navigation";

export function Footer() {
  const s = siteSettings;
  return (
    <footer className="on-night border-t-[6px] border-teal bg-night text-paper">
      <Container className="grid gap-(--space-xl) py-(--space-section) md:grid-cols-2 lg:grid-cols-12 lg:gap-(--space-gutter)">
        <div className="flex flex-col gap-(--space-s) lg:col-span-5">
          <Link href="/" className="flex items-center gap-3 self-start rounded-control">
            <BrandMark className="h-14" outline />
            <span className="font-display text-step-2 leading-none font-bold">
              {s.orgName}
            </span>
          </Link>
          <p className="max-w-[34ch] text-on-night-muted">
            <span className="font-semibold text-paper">CREATE</span> stands for{" "}
            {s.expansion}.
          </p>
          <p className="max-w-[40ch] text-on-night-muted">{s.description}</p>
        </div>

        <div className="flex flex-col gap-(--space-xs) lg:col-span-3">
          <h2 className="font-display text-step-1 font-bold">Contact us</h2>
          <ul className="flex flex-col gap-1">
            <li>
              <a className="link" href={`mailto:${s.email}`}>
                {s.email}
              </a>
            </li>
            <li>
              <a className="link" href={s.phoneHref}>
                {s.phone}
              </a>
            </li>
          </ul>
          <address className="text-on-night-muted not-italic">
            {s.address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
        </div>

        <nav aria-label="Footer" className="flex flex-col gap-(--space-xs) lg:col-span-2">
          <h2 className="font-display text-step-1 font-bold">On this site</h2>
          <ul className="grid grid-cols-2 gap-x-(--space-m) md:grid-cols-1">
            {footerNav.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="inline-flex min-h-9 items-center underline-offset-[0.2em] hover:underline"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-(--space-xs) lg:col-span-2">
          <h2 className="font-display text-step-1 font-bold">Supported by</h2>
          {s.sponsor ? (
            <p>{s.sponsor.name}</p>
          ) : (
            <p className="flex items-start gap-2 text-on-night-muted">
              <NodeMark variant="hollow" className="mt-[0.45em]" />
              <span>Sponsoring institution to be confirmed</span>
            </p>
          )}
        </div>
      </Container>

      <div className="border-t border-on-night-muted/25">
        <Container className="flex flex-col gap-2 py-(--space-m) text-step--1 text-on-night-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {2026} {s.orgName}. A not-for-profit youth organisation.
          </p>
          <p>
            <Link className="link" href={s.demoNoticeHref}>
              About the sample content on this site
            </Link>
          </p>
        </Container>
      </div>
    </footer>
  );
}
