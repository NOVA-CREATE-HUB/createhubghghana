import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { NodeMark } from "@/components/ui/node-mark";

const ROUTES = [
  { href: "/programmes", label: "Programmes", body: "What we run and who each programme is for" },
  { href: "/events", label: "Events", body: "Summits and workshops you can register for" },
  { href: "/get-involved", label: "Get involved", body: "Apply, bring us to your school, volunteer or partner" },
  { href: "/contact", label: "Contact us", body: "Ask us directly" },
];

export default function NotFound() {
  return (
    <Container className="grid gap-(--space-xl) py-(--space-section) lg:grid-cols-12 lg:gap-(--space-gutter)">
      <div className="flex flex-col gap-(--space-m) lg:col-span-6">
        <p className="flex items-center gap-2 font-semibold text-muted">
          <NodeMark variant="hollow" /> Page not found
        </p>
        <h1 className="max-w-[18ch] font-display text-step-4 font-extrabold tracking-[-0.02em]">This link doesn&apos;t lead anywhere</h1>
        <p className="max-w-(--measure-lead) text-step-1 text-muted">
          The page may have moved, or the address may have a typo. These routes are a good place to pick up again.
        </p>
        <ButtonLink href="/" className="self-start">
          Go to the home page
        </ButtonLink>
      </div>
      <nav aria-label="Popular pages" className="lg:col-span-5 lg:col-start-8">
        <ul className="border-t-2 border-night">
          {ROUTES.map((r) => (
            <li key={r.href} className="border-b border-line">
              <Link href={r.href} className="group flex flex-col gap-0.5 py-(--space-s)">
                <span className="font-display text-step-2 font-bold group-hover:underline">{r.label}</span>
                <span className="text-muted">{r.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Container>
  );
}
