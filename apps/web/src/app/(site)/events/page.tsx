import type { Metadata } from "next";
import Link from "next/link";
import { CalmNotice } from "@/components/site/calm-notice";
import { EventCards, EventsEmpty } from "@/components/site/events-v6/cards";
import { Pager } from "@/components/site/events-v6/pager";
import { pageMetadata } from "@/components/site/site-data";
import { listContent, stopIfUnavailable } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "Events",
  description: "CHSSET summits, STEMeep workshops and other CREATE Hub Ghana events: dates, places and how to register.",
  path: "/events",
});

const ARROW = (
  <span className="bi" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  </span>
);

export default async function EventsPage() {
  const [upcoming, past, programmes] = await Promise.all([
    listContent("event", { upcoming: true }),
    listContent("event", { upcoming: false }),
    listContent("programme"),
  ]);
  stopIfUnavailable(upcoming.unavailable, past.unavailable, programmes.unavailable);
  const pastNewestFirst = [...past.items].reverse();

  return (
    <div className="v6 ev6">
      <section id="upcoming" aria-labelledby="upcoming-title" className="ev-sec">
        <div className="wrap">
          <h1 id="upcoming-title" className="ev-h">
            Upcoming events
          </h1>
          <p className="ev-lede">Summits, workshops and tour stops coming up across Ghana. Pick one to see the details and how to register.</p>
          {upcoming.unavailable ? <CalmNotice what="upcoming events" /> : null}
          {upcoming.items.length ? (
            <Pager label="upcoming">{EventCards({ events: upcoming.items, programmes: programmes.items })}</Pager>
          ) : null}
          {!upcoming.items.length && !upcoming.unavailable ? (
            <EventsEmpty
              title="Nothing on the calendar just yet"
              actions={
                <>
                  <Link className="btn btn-solid" href="/get-involved#schools">
                    <span className="bl">Bring CHSSET to your school</span>
                    {ARROW}
                  </Link>
                  <Link className="text-link" href="/news">
                    Read the latest news
                  </Link>
                </>
              }>
              We are planning the next summits and workshops now. New dates appear here as soon as they are confirmed, so check back soon, or ask us to
              bring a session to your school.
            </EventsEmpty>
          ) : null}
        </div>
      </section>

      <section id="past" aria-labelledby="past-title" className="ev-sec">
        <div className="wrap">
          <h2 id="past-title" className="ev-h">
            Past events
          </h2>
          <p className="ev-lede">A look back at the summits, workshops and tour stops we have already run.</p>
          {past.unavailable ? <CalmNotice what="past events" /> : null}
          {pastNewestFirst.length ? <Pager label="past">{EventCards({ events: pastNewestFirst, programmes: programmes.items, past: true })}</Pager> : null}
          {!pastNewestFirst.length && !past.unavailable ? (
            <EventsEmpty title="Our first events are still ahead">Once an event has taken place, you will find its recap and photos here.</EventsEmpty>
          ) : null}
        </div>
      </section>
    </div>
  );
}
