import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { dateParts, formatShortDate } from "@/components/site/format";
import { EventRow } from "@/components/site/lists";
import { NvIntro, NvJumps } from "@/components/site/news-v6/bits";
import { pageMetadata } from "@/components/site/site-data";
import { shortNameOf } from "@/components/site/view";
import { listContent, type Item } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "Events",
  description: "CHSSET summits, STEMeep workshops and other CREATE Hub Ghana events: dates, places and how to register.",
  path: "/events",
});

function byMonth(events: Item<"event">[]) {
  const groups = new Map<string, Item<"event">[]>();
  for (const e of events) {
    const key = e.data.startsAt ? dateParts(e.data.startsAt).month : "Date to be confirmed";
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.entries()];
}

export default async function EventsPage() {
  const [upcoming, past, programmes] = await Promise.all([
    listContent("event", { upcoming: true }),
    listContent("event", { upcoming: false }),
    listContent("programme"),
  ]);
  const names = new Map(programmes.items.map((p) => [p.id, shortNameOf(p.data)]));
  const pastNewestFirst = [...past.items].reverse();

  return (
    <div className="nv-scope">
      <NvIntro kicker="Summits, workshops and tour stops" title="Events" lead="Register for an upcoming event, or see where we have been.">
        <NvJumps
          label="On this page"
          links={[
            { href: "#upcoming", text: "Upcoming", count: upcoming.items.length },
            { href: "#past", text: "Past", count: past.items.length },
          ]}
        />
      </NvIntro>

      <section id="upcoming" aria-labelledby="upcoming-title" className="nv-section scroll-mt-20">
        <Container>
          <div className="nv-head">
            <div>
              <p className="nv-kicker">Coming up</p>
              <h2 id="upcoming-title" className="nv-h2">
                Upcoming events
              </h2>
            </div>
          </div>
          {upcoming.unavailable ? <CalmNotice what="upcoming events" /> : null}
          {upcoming.items.length === 0 && !upcoming.unavailable ? (
            <EmptyState>
              No events are open for registration right now. Schools can{" "}
              <Link className="link" href="/get-involved#schools">
                ask us to bring CHSSET to them
              </Link>
              .
            </EmptyState>
          ) : null}
          {byMonth(upcoming.items).map(([month, events]) => (
            <div key={month}>
              <h3 className="nv-month">{month}</h3>
              <ul className="nv-rows">
                {events.map((e) => (
                  <EventRow
                    key={e.id}
                    event={e}
                    past={false}
                    headingLevel={3}
                    programmeName={e.data.programmeId ? names.get(e.data.programmeId) : undefined}
                  />
                ))}
              </ul>
            </div>
          ))}
        </Container>
      </section>

      <section id="past" aria-labelledby="past-title" className="nv-section scroll-mt-20 border-t border-[#CFCBBE]">
        <Container>
          <div className="nv-head">
            <div>
              <p className="nv-kicker">Where we have been</p>
              <h2 id="past-title" className="nv-h2">
                Past events
              </h2>
            </div>
          </div>
          {pastNewestFirst.length ? (
            <ul className="nv-past">
              {pastNewestFirst.map((e) => (
                <li key={e.id}>
                  <time dateTime={e.data.startsAt} className="nv-muted">
                    {formatShortDate(e.data.startsAt)}
                  </time>
                  <Link href={`/events/${e.slug}`}>{e.data.title}</Link>
                  <span className="nv-muted flex items-center gap-2">
                    {e.data.town}
                    {e.isDemo ? <DemoBadge /> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>Past events will be listed here after they take place.</EmptyState>
          )}
        </Container>
      </section>
    </div>
  );
}
