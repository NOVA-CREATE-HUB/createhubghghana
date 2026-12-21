import type { Metadata } from "next";
import Link from "next/link";
import { CONTENT_ROUTES, CONTENT_TYPE_LABELS, type ContentType } from "@create/contract";
import { DemoBadge } from "@/components/ui/demo-badge";
import { NodeMark } from "@/components/ui/node-mark";
import { PendingVerification } from "@/components/ui/pending-verification";
import { EmptyState } from "@/components/site/calm-notice";
import { Arrow, V6Page, V6PageHead } from "@/components/site/about-v6/page-head";
import { pageMetadata } from "@/components/site/site-data";
import { listContent } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "About the sample content",
  description: "Which parts of this website are sample content, which figures are still being verified, and why.",
  path: "/sample-content",
});

const TYPES: ContentType[] = ["programme", "event", "story", "post", "resource", "report", "tour_stop", "partner", "page"];

/** Where an item without its own page can be seen. */
const LISTED_ON: Partial<Record<ContentType, string>> = { tour_stop: "/", partner: "/partners" };

export default async function SampleContentPage() {
  const lists = await Promise.all(TYPES.map(async (type) => ({ type, ...(await listContent(type)) })));
  const [stats, partners] = await Promise.all([listContent("impact_stat"), listContent("partner")]);
  const demo = lists.map((l) => ({ type: l.type, items: l.items.filter((i) => i.isDemo) })).filter((l) => l.items.length);
  const pending = stats.items.filter((s) => !s.data.verified);
  const unapproved = partners.items.filter((p) => !p.data.approved);

  return (
    <V6Page>
      <V6PageHead
        kicker="Sample content"
        title="About the sample content on this site"
        lead="This website is new. Some of what you see is sample content that shows how the site works, and some figures are still being checked. We mark both, everywhere they appear."
      />

      <section aria-labelledby="markers-title" className="section">
        <div className="wrap">
          <p className="kicker">How to read the site</p>
          <h2 id="markers-title" className="h2">
            The two markers
          </h2>
          <dl className="markers">
            <div className="marker">
              <dt>
                <DemoBadge />
              </dt>
              <dd>
                Sample content: an example written to show a feature, such as an event, a news post or a tour stop. It does not describe a real
                event, person or school. The CREATE Hub Ghana team replaces it with real content in the content management system.
              </dd>
            </div>
            <div className="marker">
              <dt>
                <PendingVerification />
              </dt>
              <dd>
                A figure we publish as it was claimed on our earlier website, but have not yet checked against records. When the team confirms it,
                the marker changes to Verified, with the date.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="demo-title" className="section av6-band">
        <div className="wrap">
          <p className="kicker">Still to replace</p>
          <h2 id="demo-title" className="h2">
            Sample items on the site now
          </h2>
          {demo.length ? (
            <div className="demo-grid">
              {demo.map(({ type, items }) => (
                <div key={type} className="demo-group">
                  <h3>
                    {CONTENT_TYPE_LABELS[type].plural} ({items.length})
                  </h3>
                  <ul>
                    {items.map((i) => (
                      <DemoItem key={i.id} type={type} slug={i.slug} title={String((i.data as { title?: string }).title ?? i.slug)} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="av6-sub">
              <EmptyState>There is no sample content left on the site.</EmptyState>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Figures and partners being checked" className="section">
        <div className="wrap checks">
          <div>
            <h2 id="pending-title">Figures being checked ({pending.length})</h2>
            <p>
              {pending.length
                ? "Our earlier website gave two sets of figures that don't agree: smaller headline numbers and larger per-programme numbers. We show both, marked as pending, rather than pick one."
                : "Every published figure has been verified."}
            </p>
            <Link className="text-link" href="/impact#figures">
              See every figure with its source <Arrow />
            </Link>
          </div>
          <div>
            <h2>Partners awaiting approval ({unapproved.length})</h2>
            <p>
              These organisations were named on our earlier website. We show their names, not their logos, until each one confirms we may use
              their branding.
            </p>
            <Link className="text-link" href="/partners">
              See the partner list <Arrow />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="photos-title" className="section-tight">
        <div className="wrap checks">
          <div>
            <h2 id="photos-title">About the photos</h2>
            <p>
              The photos on the home page and programme pages come from the team&apos;s design files. Their licence is being confirmed, and
              they will be replaced with photos of real CREATE Hub Ghana activities. Items without a photo show a network pattern drawn from their name.
            </p>
          </div>
        </div>
      </section>
    </V6Page>
  );
}

/** One sample item, linked to where it can be seen. */
function DemoItem({ type, slug, title }: Readonly<{ type: ContentType; slug: string; title: string }>) {
  const route = CONTENT_ROUTES[type];
  const href = route ? route(slug) : LISTED_ON[type];
  return (
    <li>
      <NodeMark variant="hollow" className="mt-[0.45em] shrink-0" />
      {href ? <Link href={href}>{title}</Link> : title}
    </li>
  );
}
