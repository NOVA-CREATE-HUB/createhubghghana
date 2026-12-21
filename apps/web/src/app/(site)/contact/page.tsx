import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "@/components/site/home-v6/home-v6.css";
import "@/components/site/involve-v6/involve.css";
import { CalmNotice } from "@/components/site/calm-notice";
import { getPage } from "@/components/site/cms-page";
import { ContactForm } from "@/components/site/forms/public-forms";
import { PageSections } from "@/components/site/sections/page-sections";
import { getSettings, pageMetadata } from "@/components/site/site-data";

const PATH = "/contact";

export async function generateMetadata(): Promise<Metadata> {
  const { item } = await getPage("contact");
  return pageMetadata({
    title: item?.data.title || "Contact us",
    description: item?.data.summary || "Email, call or write to CREATE Hub Ghana in Bibiani, Western North Region, or send us a message.",
    path: PATH,
    seo: item?.data.seo,
    media: item?.media,
  });
}

const ROUTES = [
  { href: "/get-involved#students", label: "Apply as a student", note: "Join a programme" },
  { href: "/get-involved#schools", label: "Bring a programme to your school", note: "For head teachers and teachers" },
  { href: "/get-involved#volunteers", label: "Volunteer", note: "Give your time and skills" },
  { href: "/get-involved#partners", label: "Partner with us", note: "Fund, sponsor or give equipment" },
] as const;

const ICONS = {
  email: "M3 6h18v12H3zM3 7l9 6 9-6",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z",
  address: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
} as const;

function Detail({ icon, term, children }: { icon: keyof typeof ICONS; term: string; children: ReactNode }) {
  return (
    <div>
      <span className="ct-ico" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={ICONS[icon]} />
        </svg>
      </span>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function ContactPage() {
  const [{ item, unavailable }, s] = await Promise.all([getPage("contact"), getSettings()]);
  const mapHref = s.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.addressLines.join(", "))}`;
  // Contact details come from site settings; the CMS page's own detail and form sections are replaced by this layout.
  const extra = (item?.data.sections ?? []).filter((x) => x.kind !== "form" && x.id !== "details");

  return (
    <>
      <div className="v6 ct">
        <section className="pg-intro" aria-labelledby="ct-title">
          <div className="wrap">
            <p className="kicker">Talk to the team</p>
            <h1 id="ct-title">{item?.data.title || "Contact us"}</h1>
            <p className="lede">{item?.data.summary || "Email, call or write to us, or send a message below."}</p>
            {unavailable ? (
              <div className="notice">
                <CalmNotice what="the latest version of this page" />
              </div>
            ) : null}
          </div>
        </section>
        <div className="wrap">
          <div className="ct-grid">
            <section aria-labelledby="details-title" className="ct-side">
              <h2 id="details-title">Get in touch</h2>
              <dl className="ct-list">
                <Detail icon="email" term="Email">
                  <a href={`mailto:${s.email}`}>{s.email}</a>
                </Detail>
                {s.phoneHref ? (
                  <Detail icon="phone" term="Phone">
                    <a href={s.phoneHref}>{s.phone}</a>
                  </Detail>
                ) : null}
                <Detail icon="address" term="Address">
                  <address>
                    {s.addressLines.map((l) => (
                      <span key={l} className="block">
                        {l}
                      </span>
                    ))}
                  </address>
                  <a className="mt-1 inline-block" href={mapHref} rel="noopener">
                    Open in Google Maps
                  </a>
                </Detail>
              </dl>
              <div className="ct-routes">
                <h3>Applying, volunteering or partnering?</h3>
                <p>Each has its own short form, so the right person sees it first.</p>
                <div className="pathways">
                  {ROUTES.map((r) => (
                    <Link key={r.href} href={r.href}>
                      <b>{r.label}</b>
                      <small>{r.note}</small>
                      <span className="arrow-btn" aria-hidden="true">
                        <svg viewBox="0 0 16 16" fill="none">
                          <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
            <section aria-labelledby="form-title" className="ct-main">
              <h2 id="form-title">Send us a message</h2>
              <ContactForm id="contact" />
            </section>
          </div>
        </div>
      </div>
      <PageSections sections={extra} media={item?.media ?? {}} />
    </>
  );
}
