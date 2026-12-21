import Link from "next/link";
import { DemoBadge } from "@/components/ui/demo-badge";
import { NodeMark } from "@/components/ui/node-mark";
import { cx } from "@/components/ui/cx";
import type { Item } from "@/lib/public-api";
import { dateParts, formatDate, formatShortDate } from "./format";
import { NvArrow, fallbackPhoto } from "./news-v6/bits";
import { EVENT_STATE_LABELS, eventState, type EventState } from "./view";

/* ---------- events ---------- */

const STATE_STYLE: Record<EventState, string> = {
  open: "bg-sika text-night",
  full: "border border-night text-night",
  closed: "border border-dashed border-night text-night",
  past: "bg-[#ECE9E0] text-[#3D3A57]",
};

export function EventStatus({ state, className }: { state: EventState; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[0.8125rem] leading-tight font-semibold whitespace-nowrap", STATE_STYLE[state], className)}>
      <NodeMark variant={state === "open" ? "filled" : "hollow"} />
      {EVENT_STATE_LABELS[state]}
    </span>
  );
}

/** Day number above the weekday: the event list's calm date block. */
export function DateBlock({ iso, tone = "paper" }: { iso: string; tone?: "paper" | "sika" }) {
  const d = dateParts(iso);
  return (
    <span aria-hidden="true" className={cx("nv-date", tone === "sika" && "is-open")}>
      <b>{d.day}</b>
      <span>{d.weekday}</span>
    </span>
  );
}

/** One event as a row: date block, title, place, programme, status. */
export function EventRow({
  event,
  past,
  programmeName,
  headingLevel = 3,
}: {
  event: Item<"event">;
  past: boolean;
  programmeName?: string;
  headingLevel?: 2 | 3;
}) {
  const H = `h${headingLevel}` as const;
  const state = eventState(event, past);
  const place = [event.data.town, event.data.region].filter(Boolean).join(", ");
  return (
    <li className="nv-row">
      {event.data.startsAt ? <DateBlock iso={event.data.startsAt} tone={state === "open" ? "sika" : "paper"} /> : <span />}
      <div className="min-w-0">
        <H className="nv-row-title">
          <Link href={`/events/${event.slug}`}>{event.data.title}</Link>
        </H>
        <p className="nv-row-meta">
          <time dateTime={event.data.startsAt}>{formatDate(event.data.startsAt, { weekday: "long" })}</time>
          {place ? <span>. {place}</span> : null}
          {programmeName ? <span>. {programmeName}</span> : null}
        </p>
      </div>
      <div className="nv-row-side">
        {event.isDemo ? <DemoBadge className="relative z-10" /> : null}
        <EventStatus state={state} />
        <span className="nv-row-go" aria-hidden="true">
          <NvArrow />
        </span>
      </div>
    </li>
  );
}

/* ---------- partners ---------- */

/**
 * Partner names in the body face (legible at small sizes), in flowing
 * columns; logos only when the partner has approved them.
 */
export function PartnerWall({ partners, columns = "columns-2 sm:columns-3" }: { partners: Item<"partner">[]; columns?: string }) {
  const unapproved = partners.some((p) => !p.data.approved);
  return (
    <div className="flex flex-col gap-(--space-s)">
      <ul className={cx("gap-x-(--space-m) border-t border-line pt-(--space-s)", columns)}>
        {partners.map((p) => {
          const logo = p.data.approved && p.data.logoMediaId ? p.media[p.data.logoMediaId] : null;
          const name = logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo.url} alt={p.data.title} className="h-10 w-auto max-w-40 object-contain" loading="lazy" />
          ) : (
            p.data.title
          );
          return (
            <li key={p.id} className="flex break-inside-avoid items-center gap-2 py-1.5 text-step-1 leading-snug font-semibold">
              <NodeMark variant={p.data.approved ? "filled" : "hollow"} className={p.data.approved ? "text-teal-ink" : "text-muted"} />
              {p.data.url ? (
                <a href={p.data.url} rel="noopener" className="underline-offset-[0.2em] hover:underline">
                  {name}
                </a>
              ) : (
                name
              )}
              {p.isDemo ? <span className="sr-only">(sample content)</span> : null}
            </li>
          );
        })}
      </ul>
      {unapproved ? (
        <p className="flex items-start gap-2 text-step--1 text-muted">
          <NodeMark variant="hollow" className="mt-[0.4em]" />
          <span>Listed on our current website; approval to be confirmed with each organisation. Confirmed partners show a filled node.</span>
        </p>
      ) : null}
    </div>
  );
}

/* ---------- news ---------- */

const CATEGORY_LABELS: Record<string, string> = {
  news: "News",
  event_highlight: "Event highlight",
  announcement: "Announcement",
};

export function categoryLabel(c: string) {
  return CATEGORY_LABELS[c] ?? "News";
}

function leadImage(post: Item<"post">) {
  const media = post.data.heroMediaId ? post.media[post.data.heroMediaId] : undefined;
  return media && media.kind === "image" ? { src: media.url, alt: media.alt } : { src: fallbackPhoto(post.slug), alt: "" };
}

/** Lead post as a card with a picture, the rest as a dated list. */
export function NewsList({ posts, showDemoPerItem = true }: { posts: Item<"post">[]; showDemoPerItem?: boolean }) {
  const [lead, ...rest] = posts;
  if (!lead) return null;
  const leadDate = lead.publishedAt ?? lead.updatedAt;
  const img = leadImage(lead);
  return (
    <div className="nv-news">
      <article className="nv-lead">
        <div className="nv-lead-img">
          {/* CMS media is already resized by the API; the fallback photo is decorative. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.src} alt={img.alt} loading="lazy" decoding="async" />
        </div>
        <div className="nv-lead-body">
          <p className="nv-meta">
            <span className="nv-tag">{categoryLabel(lead.data.category)}</span>
            <time dateTime={leadDate}>{formatDate(leadDate)}</time>
          </p>
          <h3 className="nv-lead-title">
            <Link href={`/news/${lead.slug}`}>{lead.data.title}</Link>
          </h3>
          <p className="nv-item-sum">{lead.data.summary}</p>
          {lead.isDemo && showDemoPerItem ? <DemoBadge className="relative z-10 self-start" /> : null}
          <p className="nv-lead-foot" aria-hidden="true">
            <span className="nv-row-go">
              <NvArrow />
            </span>
            Read the post
          </p>
        </div>
      </article>
      {rest.length ? (
        <ul className="nv-items">
          {rest.map((p) => {
            const date = p.publishedAt ?? p.updatedAt;
            return (
              <li key={p.id} className="nv-item">
                <p className="nv-item-date">
                  <time dateTime={date}>{formatShortDate(date)}</time>
                </p>
                <div className="flex flex-col gap-1">
                  <h3 className="nv-item-title">
                    <Link href={`/news/${p.slug}`}>{p.data.title}</Link>
                  </h3>
                  <p className="nv-item-sum">{p.data.summary}</p>
                  {p.isDemo && showDemoPerItem ? <DemoBadge className="relative z-10 mt-1 self-start" /> : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
