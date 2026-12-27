import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { RichText } from "@/components/ui/rich-text";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { BackLink, DetailFallback } from "@/components/site/detail-bits";
import { formatDate, formatNumber, formatTime } from "@/components/site/format";
import { EventRegistrationForm } from "@/components/site/forms/public-forms";
import { EventStatus } from "@/components/site/lists";
import { NvButton } from "@/components/site/news-v6/bits";
import { pageMetadata } from "@/components/site/site-data";
import { TourMap } from "@/components/site/tour-map/tour-map";
import { eventState, shortNameOf, type EventState } from "@/components/site/view";
import { getContent, listContent, type Item, stopIfUnavailable } from "@/lib/public-api";

/** Approximate town centres, so an event's region can be marked on the small map. */
const TOWNS: Record<string, [number, number]> = {
  bibiani: [6.463, -2.319],
  kumasi: [6.688, -1.624],
  accra: [5.603, -0.187],
  tamale: [9.403, -0.843],
  "cape coast": [5.105, -1.247],
  takoradi: [4.896, -1.755],
  "sekondi-takoradi": [4.934, -1.714],
  ho: [6.601, 0.47],
  koforidua: [6.094, -0.259],
  sunyani: [7.339, -2.327],
  bolgatanga: [10.786, -0.851],
  wa: [10.06, -2.501],
};

export async function generateStaticParams() {
  const { items } = await listContent("event");
  return items.length ? items.map((e) => ({ slug: e.slug })) : [{ slug: "sample" }];
}

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getContent("event", slug);
  if (!item) return { title: "Event not found" };
  return pageMetadata({
    title: item.data.title,
    description: item.data.summary,
    path: `/events/${slug}`,
    seo: item.data.seo,
    media: item.media,
  });
}

export default function EventPage({ params }: PageProps<"/events/[slug]">) {
  return (
    <Suspense fallback={<DetailFallback label="Loading event…" />}>
      <EventDetail params={params} />
    </Suspense>
  );
}

function placesText(e: Item<"event">) {
  const cap = e.data.capacity;
  if (!cap) return "No limit set";
  const left = e.registration?.placesLeft;
  if (left == null) return `${formatNumber(cap)} places`;
  return `${formatNumber(left)} of ${formatNumber(cap)} places left`;
}

function Registration({ e, state }: { e: Item<"event">; state: EventState }) {
  if (state === "open" && e.data.externalRegistrationUrl) {
    return (
      <div className="flex flex-col gap-(--space-s)">
        <p>Registration for this event is handled by our partner.</p>
        <div>
          <NvButton href={e.data.externalRegistrationUrl} external>
            Register on the partner&apos;s website
          </NvButton>
        </div>
      </div>
    );
  }
  if (state === "open") return <EventRegistrationForm eventId={e.id} />;
  const message: Record<Exclude<EventState, "open">, string> = {
    full: "This event is full. Every place has been taken.",
    closed: "Registration for this event is not open.",
    past: "This event has already taken place.",
  };
  return (
    <div className="flex flex-col gap-(--space-s)">
      <p className="nv-h3">{message[state]}</p>
      <EmptyState>
        See{" "}
        <Link className="link" href="/events#upcoming">
          other upcoming events
        </Link>
        , or{" "}
        <Link className="link" href="/contact">
          contact us
        </Link>{" "}
        to ask about the next date.
      </EmptyState>
    </div>
  );
}

function EventFacts({ e, prog, place, endTime }: { e: Item<"event">; prog?: Item<"programme">; place: string; endTime: string }) {
  return (
    <dl className="nv-facts w-full">
      <div>
        <dt>Date and time</dt>
        <dd>
          {e.data.startsAt ? (
            <time dateTime={e.data.startsAt}>
              {formatDate(e.data.startsAt, { weekday: "long" })}, {formatTime(e.data.startsAt)}
              {endTime ? ` to ${endTime}` : ""}
            </time>
          ) : (
            "To be confirmed"
          )}
        </dd>
      </div>
      <div>
        <dt>Place</dt>
        <dd>{place || "To be confirmed"}</dd>
      </div>
      <div>
        <dt>Programme</dt>
        <dd>
          {prog ? (
            <Link className="link" href={`/programmes/${prog.slug}`}>
              {shortNameOf(prog.data)}
            </Link>
          ) : (
            "General"
          )}
        </dd>
      </div>
      <div>
        <dt>Places</dt>
        <dd>{placesText(e)}</dd>
      </div>
    </dl>
  );
}

async function EventDetail({ params }: Pick<PageProps<"/events/[slug]">, "params">) {
  const { slug } = await params;
  const { item: e, unavailable } = await getContent("event", slug);
  stopIfUnavailable(unavailable);
  if (!e) {
    if (unavailable)
      return (
        <Container className="py-(--space-2xl)">
          <h1 className="nv-h1 mb-(--space-m)">Event</h1>
          <CalmNotice what="this event" />
        </Container>
      );
    notFound();
  }
  const [upcoming, programme] = await Promise.all([
    listContent("event", { upcoming: true }),
    e.data.programmeId ? listContent("programme", { ids: [e.data.programmeId] }) : Promise.resolve(null),
  ]);
  stopIfUnavailable(upcoming.unavailable, programme?.unavailable ?? false);
  const past = !upcoming.unavailable && !upcoming.items.some((u) => u.id === e.id);
  const state = eventState(e, past);
  const prog = programme?.items[0];
  const coords = TOWNS[e.data.town.trim().toLowerCase()];
  const place = [e.data.venue, e.data.town, e.data.region].filter(Boolean).join(", ");
  const endTime = e.data.endsAt ? formatTime(e.data.endsAt) : "";

  return (
    <article className="nv-scope">
      <header className="nv-article-head">
        <Container className="flex flex-col items-start py-[clamp(40px,5vw,72px)]">
          <BackLink href="/events">All events</BackLink>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <EventStatus state={state} />
            {e.isDemo ? <DemoBadge /> : null}
          </div>
          <p className="nv-kicker mt-6">{prog ? shortNameOf(prog.data) : "CREATE Hub Ghana event"}</p>
          <h1 className="nv-h1 max-w-[24ch]">{e.data.title}</h1>
          <p className="nv-lede">{e.data.summary}</p>
          {state === "open" ? (
            <div className="mt-8">
              <NvButton href="#register">Register for this event</NvButton>
            </div>
          ) : null}
          <EventFacts e={e} prog={prog} place={place} endTime={endTime} />
        </Container>
      </header>

      <Container className="grid gap-x-(--space-gutter) gap-y-12 py-[clamp(48px,6vw,88px)] lg:grid-cols-12">
        <div className="flex flex-col gap-(--space-l) lg:col-span-6">
          <section aria-labelledby="about-title" className="flex flex-col gap-4">
            <div>
              <p className="nv-kicker">What to expect</p>
              <h2 id="about-title" className="nv-h2">
                About this event
              </h2>
            </div>
            {e.data.description.length ? (
              <RichText value={e.data.description} headingOffset={1} className="text-[1.0625rem] leading-[1.65] text-[#3D3A57]" />
            ) : (
              <p>{e.data.summary}</p>
            )}
          </section>
          {coords ? (
            <figure className="flex items-center gap-(--space-m) rounded-[12px] border border-[#E2DFD5] bg-white p-4">
              <TourMap
                quiet
                stops={[{ id: e.id, title: e.data.venue || e.data.town, town: e.data.town, region: e.data.region || null, lat: coords[0], lng: coords[1], visitDate: null, studentsReached: null, verified: true, isDemo: e.isDemo }]}
                label={`Map of Ghana marking ${e.data.town}`}
                className="w-[min(40%,9rem)]"
              />
              <figcaption className="nv-muted">
                {e.data.town}
                {e.data.region ? `, ${e.data.region} Region` : ""}
              </figcaption>
            </figure>
          ) : null}
        </div>
        <section id="register" aria-labelledby="register-title" className="scroll-mt-24 lg:col-span-6">
          <div className="nv-register">
            <div>
              <p className="nv-kicker">{state === "open" ? "Book your place" : "Registration"}</p>
              <h2 id="register-title" className="nv-h2">
                Register
              </h2>
            </div>
            <Registration e={e} state={state} />
          </div>
        </section>
      </Container>
    </article>
  );
}
