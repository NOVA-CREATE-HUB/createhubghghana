import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import type { HomepagePayload, HomepageSectionKey } from "@create/contract";
import { Container } from "@/components/ui/container";
import { CalmNotice } from "@/components/site/calm-notice";
import { HomeV6 } from "@/components/site/home-v6/home";
import { EventCards, EventsEmpty } from "@/components/site/events-v6/cards";
import { pageMetadata } from "@/components/site/site-data";
import { getSingleton, listContent, type Item, stopIfUnavailable } from "@/lib/public-api";

type Section = HomepagePayload["sections"][number];

const DEFAULT_HEADINGS: Record<HomepageSectionKey, string> = {
  pathways: "How you can take part",
  programmes: "Programmes",
  impact: "What we have done so far",
  tour_map: "Where the tour has been",
  events: "Upcoming events",
  stories: "Stories",
  partners: "Listed partners",
  news: "News",
};

/** The CMS decides order, visibility and headings; unknown or missing keys fall back. */
function sectionConfig(home: HomepagePayload | null) {
  const configured = home?.sections ?? [];
  const all: Section[] = configured.length
    ? configured
    : (Object.keys(DEFAULT_HEADINGS) as HomepageSectionKey[]).map((key) => ({ key, enabled: true, heading: "", intro: "" }));
  const byKey = new Map(all.map((s) => [s.key, s]));
  const heading = (key: HomepageSectionKey) => byKey.get(key)?.heading || DEFAULT_HEADINGS[key];
  const enabled = (key: HomepageSectionKey) => byKey.get(key)?.enabled ?? false;
  return { all: all.filter((s) => s.enabled), byKey, heading, enabled };
}

export async function generateMetadata(): Promise<Metadata> {
  const { data, media } = await getSingleton("homepage");
  const meta = pageMetadata({
    title: data?.seo.title || "Career readiness for young Ghanaians",
    description: data?.seo.description || data?.hero.subheading,
    path: "/",
    seo: data?.seo,
    media,
  });
  // The home page uses the site's default title as-is, without the template.
  return { ...meta, title: { absolute: data?.seo.title || "CREATE Hub Ghana: career readiness for young Ghanaians" } };
}

export default async function HomePage() {
  const homeRes = await getSingleton("homepage");
  const home = homeRes.data;
  const cfg = sectionConfig(home);

  const [programmes, stats, stops, events, partners] = await Promise.all([
    listContent("programme", home?.featuredProgrammeIds.length ? { ids: home.featuredProgrammeIds } : {}),
    listContent("impact_stat", { ids: home?.impactStatIds ?? [] }),
    listContent("tour_stop"),
    listContent("event", home?.featuredEventIds.length ? { ids: home.featuredEventIds } : { upcoming: true, limit: 3 }),
    listContent("partner"),
  ]);
  const [upcomingAll, allProgrammes] = await Promise.all([listContent("event", { upcoming: true }), listContent("programme")]);
  stopIfUnavailable(homeRes.unavailable, programmes.unavailable, stats.unavailable, stops.unavailable, events.unavailable, partners.unavailable, upcomingAll.unavailable);
  const upcomingIds = new Set(upcomingAll.items.map((e) => e.id));

  // Events keep their own layout and follow the CMS order and switch.
  const extraBlocks: Partial<Record<HomepageSectionKey, (s: Section) => ReactNode>> = {
    events: (s) => (
      <HomeEvents key="events" heading={cfg.heading("events")} intro={s.intro} items={events.items.filter((e) => upcomingIds.has(e.id))} programmes={allProgrammes.items} />
    ),
  };
  const extra = cfg.all.map((s) => extraBlocks[s.key]?.(s) ?? null);

  return (
    <>
      <Announcement announcement={home?.announcement} />
      <HomeV6
        hero={home?.hero}
        pathways={home?.pathways ?? []}
        heading={cfg.heading}
        show={{
          programmes: cfg.enabled("programmes") && !programmes.unavailable,
          impact: cfg.enabled("impact") && !stats.unavailable,
          partners: cfg.enabled("partners") && !partners.unavailable,
          tour: cfg.enabled("tour_map") && !stops.unavailable,
          pathways: cfg.enabled("pathways"),
        }}
        programmes={programmes.items}
        stats={stats.items}
        partners={partners.items}
        stops={stops.items}
        extra={extra}
        notice={homeRes.unavailable ? <CalmNotice what="the latest home page content" /> : null}
      />
    </>
  );
}

function HomeEvents({ heading, intro, items, programmes }: { heading: string; intro?: string; items: Item<"event">[]; programmes: Item<"programme">[] }) {
  return (
    <section aria-labelledby="events-title" className="ev6 ev-home">
      <div className="wrap">
        <div className="ev-home-head">
          <div>
            <h2 id="events-title" className="ev-h">
              {heading}
            </h2>
            <p className="ev-lede">{intro || "Summits, workshops and tour stops you can register for."}</p>
          </div>
          <Link href="/events" className="btn btn-sm">
            <span className="bl">See all events</span>
            <span className="bi" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </Link>
        </div>
        {items.length ? (
          <ul className="ev-list">{EventCards({ events: items.slice(0, 3), programmes })}</ul>
        ) : (
          <EventsEmpty title="Nothing on the calendar just yet">
            New summits and workshops appear here as soon as they are confirmed. Schools can ask us to bring CHSSET to them.
          </EventsEmpty>
        )}
      </div>
    </section>
  );
}
function Announcement({ announcement }: { announcement?: HomepagePayload["announcement"] }) {
  if (!announcement?.enabled || !announcement.text) return null;
  return (
    <div className="border-b border-night bg-sika">
      <Container className="flex flex-wrap items-center gap-x-(--space-s) gap-y-1 py-2.5 font-semibold">
        <p>{announcement.text}</p>
        {announcement.link?.href ? (
          <Link href={announcement.link.href} className="underline decoration-2 underline-offset-[0.2em]">
            {announcement.link.label}
          </Link>
        ) : null}
      </Container>
    </div>
  );
}
