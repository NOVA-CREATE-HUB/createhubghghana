import Link from "next/link";
import type { CSSProperties } from "react";
import { CORE_AREA_LABELS, type RichText as RichTextValue } from "@create/contract";
import { RichText } from "@/components/ui/rich-text";
import { SchoolInterestForm, StudentApplicationForm, VolunteerForm } from "@/components/site/forms/public-forms";
import { EventRow } from "@/components/site/lists";
import { programmePhotoList } from "@/components/site/programme-photos";
import { ProgrammeName } from "@/components/site/programme-rows";
import { TourMap } from "@/components/site/tour-map/tour-map";
import { TourStopList } from "@/components/site/tour-map/tour-stop-list";
import { audienceLabel, isPlanned, shortNameOf, type toTourStops } from "@/components/site/view";
import type { Item } from "@/lib/public-api";
import { Btn, Crumbs, PhotoStrip, SampleTag, StatusTag, TextLink } from "./ui";

/* Programme detail page sections, in the home page's v6 language. */

type P = Item<"programme">;

function applyLabel(p: P) {
  return p.data.applicationForm.formType === "school_interest" ? "Register your school's interest" : "Apply to join";
}

/** Title and summary, then three photos across the full width. */
export function DetailHead({ p, cta }: { p: P; cta: boolean }) {
  const name = shortNameOf(p.data);
  const planned = isPlanned(p);
  return (
    <header className="pv-head">
      <div className="wrap">
        <Crumbs trail={[{ href: "/", label: "Home" }, { href: "/programmes", label: "Programmes" }, { label: name }]} />
        <p className="kicker">{planned ? "Planned programme" : "Programme"}</p>
        <h1>
          <ProgrammeName slug={p.slug}>{name}</ProgrammeName>
          {p.data.shortName && p.data.shortName !== p.data.title ? <span className="sr-only">: {p.data.title}</span> : null}
        </h1>
        {p.data.shortName && p.data.shortName !== p.data.title ? (
          <p className="pv-full" aria-hidden="true">
            {p.data.title}
          </p>
        ) : null}
        <p className="lede">{p.data.summary}</p>
        <div className="pv-meta">
          <StatusTag planned={planned} />
          {p.isDemo ? <SampleTag /> : null}
        </div>
        <div className="actions">
          {cta ? <Btn href="#apply">{applyLabel(p)}</Btn> : null}
          <TextLink href="/programmes">All programmes</TextLink>
        </div>
        <PhotoStrip photos={programmePhotoList(p)} eager />
      </div>
    </header>
  );
}

function FactsPanel({ p, cta }: { p: P; cta: boolean }) {
  return (
    <dl className="pv-facts" aria-label={`${shortNameOf(p.data)} at a glance`}>
      <div>
        <dt>Who it&apos;s for</dt>
        <dd>
          {p.data.beneficiaries.length ? (
            <ul>
              {p.data.beneficiaries.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : (
            audienceLabel(p.data) || "To be confirmed"
          )}
        </dd>
      </div>
      {p.data.eligibility.length ? (
        <div>
          <dt>Eligibility</dt>
          <dd>
            <ul>
              {p.data.eligibility.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </dd>
        </div>
      ) : null}
      {p.data.coreAreas.length ? (
        <div>
          <dt>Core areas</dt>
          <dd>
            <ul>
              {p.data.coreAreas.map((a) => (
                <li key={a}>{CORE_AREA_LABELS[a]}</li>
              ))}
            </ul>
          </dd>
        </div>
      ) : null}
      {cta ? (
        <div className="actions">
          <Btn href="#apply">{applyLabel(p)}</Btn>
        </div>
      ) : null}
    </dl>
  );
}

/** Description on the left, facts on the right. */
export function DetailAbout({ p, cta }: { p: P; cta: boolean }) {
  return (
    <section className="section" aria-labelledby="what-title">
      <div className="wrap pv-two">
        <div>
          <h2 id="what-title" className="pv-h2">
            {isPlanned(p) ? "What it will do" : "What it does"}
          </h2>
          {p.data.description.length ? <RichText value={p.data.description} className="pv-rich" headingOffset={1} /> : <p className="pv-rich">{p.data.summary}</p>}
        </div>
        <FactsPanel p={p} cta={cta} />
      </div>
    </section>
  );
}

/** "How to take part" as joined steps when it is a list or several paragraphs. */
function Steps({ value }: { value: RichTextValue }) {
  const list = value.find((b) => b.type === "list");
  const steps =
    list && list.type === "list"
      ? list.items.map((i) => i.map((n) => n.text).join(""))
      : value.filter((b) => b.type === "paragraph").map((b) => (b.type === "paragraph" ? b.content.map((n) => n.text).join("") : ""));
  if (steps.length < 2) return <RichText value={value} className="pv-rich" />;
  return (
    <ol className="pv-steps">
      {steps.map((s, i) => (
        <li key={s}>
          <span className="sr-only">Step {i + 1}: </span>
          {s}
        </li>
      ))}
    </ol>
  );
}

export function DetailPlan({ p }: { p: P }) {
  const hasObjectives = p.data.objectives.length > 0;
  const hasSteps = p.data.howToParticipate.length > 0;
  if (!hasObjectives && !hasSteps) return null;
  return (
    <section className="pv-section" aria-label="Objectives and how to take part">
      <div className="wrap pv-two">
        {hasObjectives ? (
          <div>
            <h2 className="pv-h3">Objectives</h2>
            <ul className="pv-objectives">
              {p.data.objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {hasSteps ? (
          <div>
            <h2 className="pv-h3">How to take part</h2>
            <Steps value={p.data.howToParticipate} />
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function DetailTour({ stops }: { stops: ReturnType<typeof toTourStops> }) {
  if (!stops.length) return null;
  return (
    <section className="pv-section" aria-labelledby="tour-title">
      <div className="wrap pv-two">
        <div>
          <h2 id="tour-title" className="pv-h2">
            Where the tour has been
          </h2>
          <TourStopList stops={stops} headingId="tour-title" />
        </div>
        <div className="pv-map">
          <TourMap stops={stops} />
        </div>
      </div>
    </section>
  );
}

/** Background photos for the impact band; the first one not already in the photo row is used. */
const IMPACT_BG = ["impact-girls", "commit-schoolgirl", "classroom-laptop"];

/** "Our impact on X": the programme's stats on the dark stage, each with its verification status. */
export function DetailImpact({ p, stats }: { p: P; stats: Item<"impact_stat">[] }) {
  if (!stats.length) return null;
  const name = shortNameOf(p.data);
  const planned = isPlanned(p);
  const used = new Set(programmePhotoList(p).map((ph) => ph.src));
  const bg = IMPACT_BG.map((f) => `/v6/photos/${f}-sm.webp`).find((src) => !used.has(src)) ?? `/v6/photos/${IMPACT_BG[0]}-sm.webp`;
  const shown = stats.slice(0, 4);
  return (
    <section className="impact pv-impact" aria-labelledby="impact-title" style={{ "--n": shown.length } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="bg" src={bg} alt="" loading="lazy" />
      <div className="wrap">
        <p className="kicker">{planned ? "Planned figures" : "Figures so far"}</p>
        <h2 id="impact-title">Our impact on {name}</h2>
        <dl className="stats">
          {shown.map((s) => (
            <div key={s.id}>
              <dt>{s.data.title}</dt>
              <dd className="num">
                {s.data.value.toLocaleString("en-GB")}
                {s.data.suffix}
              </dd>
              {s.data.verified ? (
                <dd className="verified">
                  Verified
                  {s.data.verifiedAt ? ` ${new Date(s.data.verifiedAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}` : ""}
                </dd>
              ) : (
                <dd className="pending">Pending verification</dd>
              )}
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function DetailEvents({ name, events }: { name: string; events: Item<"event">[] }) {
  return (
    <section className="pv-section" aria-labelledby="events-title">
      <div className="wrap">
        <h2 id="events-title" className="pv-h2">
          Upcoming {name} events
        </h2>
        {events.length ? (
          <ul className="border-t-2 border-night">
            {events.map((e) => (
              <EventRow key={e.id} event={e} past={false} />
            ))}
          </ul>
        ) : (
          <p className="pv-empty">
            No {name} events are scheduled yet. New dates will appear here and on the{" "}
            <Link className="link" href="/events">
              events page
            </Link>
            .
          </p>
        )}
      </div>
    </section>
  );
}

export function DetailStories({ name, stories }: { name: string; stories: Item<"story">[] }) {
  if (!stories.length) return null;
  return (
    <section className="pv-section" aria-labelledby="stories-title">
      <div className="wrap">
        <h2 id="stories-title" className="pv-h2">
          Stories from {name}
        </h2>
        <ul className="pv-stories">
          {stories.map((s) => (
            <li key={s.id}>
              <Link href={`/stories/${s.slug}`}>{s.data.title}</Link>
              <p>{s.data.summary}</p>
              {s.isDemo ? <SampleTag /> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ClosedApply({ p }: { p: P }) {
  const name = shortNameOf(p.data);
  const planned = isPlanned(p);
  const fallback = planned ? `${name} is a planned initiative. We will open it to students and schools once it is ready.` : "Applications are not open at the moment.";
  return (
    <div className="pv-closed">
      <h2 id="apply-title">{planned ? `${name} is not open yet` : `Applications for ${name} are closed`}</h2>
      <p className="statement">{p.data.applicationForm.closedMessage || fallback}</p>
      <p>{planned ? "Organisations that want to help build it can tell us how they could support it." : "You can still ask us when it will open."}</p>
      <div className="actions">
        <Btn href={planned ? "/get-involved#partners" : "/contact"}>{planned ? "Partner with us" : "Ask us when it opens"}</Btn>
      </div>
    </div>
  );
}

const FORM_COPY = {
  student_application: { heading: (n: string) => `Apply to join ${n}`, lead: "Tell us a little about yourself. It takes about five minutes." },
  school_interest: { heading: (n: string) => `Bring ${n} to your school`, lead: "Tell us about your school and we'll get in touch to plan a visit." },
  volunteer: { heading: (n: string) => `Volunteer with ${n}`, lead: "Tell us how you could help and when you're free." },
} as const;

export function DetailApply({ p, schoolOptions }: { p: P; schoolOptions: { id: string; label: string }[] }) {
  const form = p.data.applicationForm;
  const open = form.enabled && !isPlanned(p);
  const copy = FORM_COPY[form.formType];
  return (
    <section id="apply" aria-labelledby="apply-title" className="pv-section pv-apply">
      <div className="wrap">
        {open ? (
          <div className="pv-apply-card">
            <h2 id="apply-title">{copy.heading(shortNameOf(p.data))}</h2>
            <p>{copy.lead}</p>
            {form.formType === "student_application" ? <StudentApplicationForm id="apply" programmes={[]} programmeId={p.id} /> : null}
            {form.formType === "school_interest" ? <SchoolInterestForm id="apply" programmes={schoolOptions} programmeId={p.id} /> : null}
            {form.formType === "volunteer" ? <VolunteerForm id="apply" /> : null}
          </div>
        ) : (
          <ClosedApply p={p} />
        )}
      </div>
    </section>
  );
}
