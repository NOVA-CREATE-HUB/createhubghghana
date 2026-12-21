import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import type { HomepagePayload, HomepageSectionKey } from "@create/contract";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { ImageSlot } from "@/components/ui/image-slot";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { HomeV6 } from "@/components/site/home-v6/home";
import { EventRow, NewsList } from "@/components/site/lists";
import { pageMetadata } from "@/components/site/site-data";
import { shortNameOf } from "@/components/site/view";
import { getSingleton, listContent, type Item } from "@/lib/public-api";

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

  const [programmes, stats, stops, events, stories, posts, partners] = await Promise.all([
    listContent("programme", home?.featuredProgrammeIds.length ? { ids: home.featuredProgrammeIds } : {}),
    listContent("impact_stat", { ids: home?.impactStatIds ?? [] }),
    listContent("tour_stop"),
    listContent("event", home?.featuredEventIds.length ? { ids: home.featuredEventIds } : { upcoming: true, limit: 3 }),
    listContent("story", home?.featuredStoryIds.length ? { ids: home.featuredStoryIds } : { limit: 1 }),
    listContent("post", { limit: 3 }),
    listContent("partner"),
  ]);
  const upcomingIds = new Set((await listContent("event", { upcoming: true })).items.map((e) => e.id));
  const programmeNames = new Map(programmes.items.map((p) => [p.id, shortNameOf(p.data)]));

  // Events, stories and news keep their own layouts and follow the CMS order and switches.
  const extraBlocks: Partial<Record<HomepageSectionKey, (s: Section) => ReactNode>> = {
    events: (s) => (
      <HomeEvents key="events" heading={cfg.heading("events")} intro={s.intro} items={events.items.filter((e) => upcomingIds.has(e.id))} programmeNames={programmeNames} />
    ),
    stories: (s) => <HomeStory key="stories" heading={cfg.heading("stories")} intro={s.intro} story={stories.items[0]} />,
    news: (s) => <HomeNews key="news" heading={cfg.heading("news")} intro={s.intro} posts={posts.items} />,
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

function HomeEvents({
  heading,
  intro,
  items,
  programmeNames,
}: {
  heading: string;
  intro?: string;
  items: Item<"event">[];
  programmeNames: Map<string, string>;
}) {
  return (
    <section aria-labelledby="events-title" className="py-(--space-section)">
      <Container className="grid gap-(--space-l) lg:grid-cols-12 lg:gap-(--space-gutter)">
        <div className="flex flex-col gap-(--space-s) lg:col-span-4">
          <h2 id="events-title" className="font-display text-step-3 font-bold tracking-[-0.015em]">
            {heading}
          </h2>
          <p className="text-muted">{intro || "Summits, workshops and tour stops you can register for."}</p>
          <Link href="/events" className="link self-start font-semibold">
            See all events
          </Link>
        </div>
        <div className="lg:col-span-8">
          {items.length ? (
            <ul className="border-t-2 border-night">
              {items.map((e) => (
                <EventRow key={e.id} event={e} past={false} programmeName={e.data.programmeId ? programmeNames.get(e.data.programmeId) : undefined} />
              ))}
            </ul>
          ) : (
            <EmptyState>
              No events are open for registration right now. Schools can{" "}
              <Link className="link" href="/get-involved#schools">
                ask us to bring CHSSET to them
              </Link>
              .
            </EmptyState>
          )}
        </div>
      </Container>
    </section>
  );
}

function HomeStory({ heading, intro, story }: { heading: string; intro?: string; story?: Item<"story"> }) {
  if (!story) return null;
  return (
    <section aria-labelledby="stories-title" className="bg-mist py-(--space-section)">
      <Container className="grid items-center gap-(--space-l) md:grid-cols-12 md:gap-(--space-gutter)">
        <ImageSlot
          media={story.data.heroMediaId ? story.media[story.data.heroMediaId] : null}
          seed={story.slug}
          tone="night"
          ratio="5 / 4"
          className="md:col-span-5"
        />
        <div className="group relative flex flex-col gap-(--space-s) md:col-span-7 md:pl-(--space-l)">
          <h2 id="stories-title" className="text-step-0 font-semibold text-teal-ink">
            {heading}
          </h2>
          {story.isDemo ? <DemoBadge className="relative z-10 self-start" /> : null}
          <p className="max-w-[22ch] font-display text-step-4 leading-[1.06] font-extrabold tracking-[-0.02em]">
            <Link href={`/stories/${story.slug}`} className="decoration-[3px] underline-offset-[0.12em] after:absolute after:inset-0 group-hover:underline">
              {story.data.title}
            </Link>
          </p>
          <p className="max-w-(--measure-lead) text-step-1 text-muted">{intro || story.data.summary}</p>
          <Link href="/impact#stories" className="link relative z-10 self-start font-semibold">
            All impact stories
          </Link>
        </div>
      </Container>
    </section>
  );
}

function NewsColumn({ heading, intro, posts, className }: { heading: string; intro?: string; posts: Item<"post">[]; className?: string }) {
  const allDemo = posts.length > 0 && posts.every((p) => p.isDemo);
  return (
    <div role="region" aria-labelledby="news-title" className={`flex flex-col gap-(--space-l) ${className ?? ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-(--space-s)">
        <h2 id="news-title" className="font-display text-step-3 font-bold tracking-[-0.015em]">
          {heading}
        </h2>
        {allDemo ? <DemoBadge label="Sample posts" /> : null}
      </div>
      {intro ? <p className="text-muted">{intro}</p> : null}
      {posts.length ? <NewsList posts={posts} showDemoPerItem={!allDemo} /> : <EmptyState>No news yet. New posts will appear here.</EmptyState>}
      <Link href="/news" className="link self-start font-semibold">
        See all news and resources
      </Link>
    </div>
  );
}

function HomeNews({ heading, intro, posts }: { heading: string; intro?: string; posts: Item<"post">[] }) {
  return (
    <section className="py-(--space-section)">
      <Container>
        <NewsColumn heading={heading} intro={intro} posts={posts} className="max-w-4xl" />
      </Container>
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
