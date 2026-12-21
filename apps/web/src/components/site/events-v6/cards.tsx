import Link from "next/link";
import type { ReactNode } from "react";
import type { Item } from "@/lib/public-api";
import { formatDate, formatTime } from "@/components/site/format";
import { EVENT_STATE_LABELS, eventState, shortNameOf } from "@/components/site/view";
import { fallbackPhoto } from "@/components/site/news-v6/bits";
import { programmePhotoList } from "@/components/site/programme-photos";
import "@/components/site/home-v6/home-v6.css";
import "./events.css";

/* Events page in the LiTT-style layout: horizontal cards (photo left, meta pill, title,
   two-line summary, programme, then a divider and View details), in our v6 colours. */

const ICONS = {
  date: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  time: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  place: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
};

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function timeRange(e: Item<"event">) {
  const start = formatTime(e.data.startsAt);
  const end = e.data.endsAt ? formatTime(e.data.endsAt) : "";
  return end && end !== start ? `${start} – ${end} GMT` : `${start} GMT`;
}

export function EventCard({ e, past, photo, programme }: { e: Item<"event">; past: boolean; photo: string; programme?: string }) {
  const state = eventState(e, past);
  const place = [e.data.venue, e.data.town, e.data.region].filter(Boolean).slice(0, 2).join(", ") || "Venue to be confirmed";
  return (
    <li className="ev-card">
      <figure className="ev-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" loading="lazy" />
        <span className="ev-pills">
          <span className={`ev-pill ev-pill-${state}`}>{EVENT_STATE_LABELS[state]}</span>
          {e.isDemo ? <span className="ev-pill ev-pill-sample">Sample content</span> : null}
        </span>
      </figure>
      <div className="ev-body">
        <p className="ev-meta">
          <span>
            <Icon d={ICONS.date} />
            <time dateTime={e.data.startsAt}>{formatDate(e.data.startsAt, { weekday: "short", month: "short" })}</time>
          </span>
          <span>
            <Icon d={ICONS.time} />
            {timeRange(e)}
          </span>
          <span>
            <Icon d={ICONS.place} />
            {place}
          </span>
        </p>
        <h3 className="ev-title">
          <Link href={`/events/${e.slug}`}>{e.data.title}</Link>
        </h3>
        <p className="ev-summary">{e.data.summary}</p>
        {programme ? (
          <p className="ev-prog">
            <span className="ev-prog-dot" aria-hidden="true" />
            {programme} <em>(Programme)</em>
          </p>
        ) : null}
      </div>
      <div className="ev-side">
        <span className="btn btn-sm" aria-hidden="true">
          <span className="bl">View details</span>
          <span className="bi">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </span>
      </div>
    </li>
  );
}

/** A designed "nothing here yet" panel: a small empty calendar beside the message. */
export function EventsEmpty({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ev-empty">
      <div className="ev-cal" aria-hidden="true">
        <span className="ev-cal-top">
          <i />
          <i />
        </span>
        <span className="ev-cal-grid">
          {Array.from({ length: 28 }, (_, i) => (
            <b key={i} className={i === 17 ? "is-today" : undefined} />
          ))}
        </span>
      </div>
      <div className="ev-empty-copy">
        <h3>{title}</h3>
        <p>{children}</p>
        {actions ? <div className="ev-empty-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

/** Event cards for any list (events page, home page, programme pages): picks each card's photo
    (the event's own, else its programme's, else a design photo) and its programme name. */
export function EventCards({ events, programmes, past = false }: { events: Item<"event">[]; programmes: Item<"programme">[]; past?: boolean }) {
  const byId = new Map(programmes.map((p) => [p.id, p]));
  return events.map((e) => {
    const prog = e.data.programmeId ? byId.get(e.data.programmeId) : undefined;
    const hero = e.data.heroMediaId ? e.media[e.data.heroMediaId] : null;
    const photo = hero?.url ?? (prog ? programmePhotoList(prog)[0].src : fallbackPhoto(e.slug));
    return <EventCard key={e.id} e={e} past={past} photo={photo} programme={prog ? shortNameOf(prog.data) : undefined} />;
  });
}
