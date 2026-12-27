import Link from "next/link";
import { CORE_AREAS, CORE_AREA_LABELS } from "@create/contract";
import styles from "@/components/site/programme-filter.module.css";
import { AUDIENCE_LABELS, audienceLabel, isPlanned, shortNameOf } from "@/components/site/view";
import type { Item } from "@/lib/public-api";
import { programmePhotoList } from "@/components/site/programme-photos";
import { FilterMenu } from "./filter-menu";
import { ProgrammeSearch } from "./search";
import { Btn, SampleTag, StatusTag, TextLink } from "./ui";

/* Programmes page: a filterable grid of photo cards, then the five core areas and a "help me choose" band. */

const FILTERS = [
  { value: "all", label: "All" },
  { value: "students", label: "For students" },
  { value: "schools", label: "For schools" },
  { value: "volunteers", label: "For volunteers" },
  { value: "partners", label: "For partners" },
  { value: "planned", label: "Planned" },
];

function whoFor(p: Item<"programme">) {
  return audienceLabel(p.data) || p.data.audiences.map((a) => AUDIENCE_LABELS[a]).join(", ") || "To be confirmed";
}

function FlowArrow({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function ProgrammeCard({ p }: { p: Item<"programme"> }) {
  const planned = isPlanned(p);
  const name = shortNameOf(p.data);
  const hero = p.data.heroMediaId ? p.media[p.data.heroMediaId] : null;
  const photo = hero ? { src: hero.url } : programmePhotoList(p)[0];
  return (
    <li
      className="pc-item"
      id={p.slug}
      data-search={[name, p.data.title, p.data.summary, whoFor(p)].join(" ").toLowerCase()}
      data-aud={p.data.audiences.join(" ")} data-status={planned ? "planned" : "active"}>
      <Link className="pc" href={`/programmes/${p.slug}`} aria-labelledby={`pc-${p.slug}`}>
        <figure className="pc-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} alt="" loading="lazy" />
          <span className="pc-pills">
            <StatusTag planned={planned} />
            {p.isDemo ? <SampleTag /> : null}
          </span>
        </figure>
        <div className="pc-body">
          <h2 className="pc-name" id={`pc-${p.slug}`}>
            {name}
          </h2>
          {p.data.shortName && p.data.shortName !== p.data.title ? <p className="pc-full">{p.data.title}</p> : null}
          <p className="pc-summary">{p.data.summary}</p>
          <p className="pc-meta">
            <span className="pc-dot" aria-hidden="true" />
            {whoFor(p)}
          </p>
          <span className="flow-btn">
            <FlowArrow className="fa fa-in" />
            <span className="fl">View details</span>
            <span className="fc" aria-hidden="true" />
            <FlowArrow className="fa fa-out" />
          </span>
        </div>
      </Link>
    </li>
  );
}

const FILTER_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 7h16M7 12h10M10 17h4" />
  </svg>
);

export function ProgrammeGrid({ items }: { items: Item<"programme">[] }) {
  return (
    <div className={styles.scope} data-pc-scope>
      <div className="pc-bar">
        <ProgrammeSearch total={items.length} />
        <FilterMenu
          summary={
            <summary className="pc-filter-btn">
              {FILTER_ICON}
              Filters
            </summary>
          }
        >
          <fieldset className="pc-panel">
            <legend>Show programmes</legend>
            {FILTERS.map((f) => (
              <label key={f.value} className="pc-opt">
                <input type="radio" name="programme-filter" value={f.value} defaultChecked={f.value === "all"} />
                <span>{f.label}</span>
              </label>
            ))}
          </fieldset>
        </FilterMenu>
      </div>
      <ul className="pc-grid">
        {items.map((p) => (
          <ProgrammeCard key={p.id} p={p} />
        ))}
      </ul>
    </div>
  );
}

export function HelpChoosing() {
  return (
    <section className="pc-help" aria-labelledby="help-title">
      <div className="wrap">
        <h2 id="help-title">Not sure which programme fits?</h2>
        <p>Tell us who you are and what you are looking for, and we will point you to the right one.</p>
        <div className="actions">
          <Btn href="/get-involved">Find your way in</Btn>
          <TextLink href="/contact">Talk to us</TextLink>
        </div>
      </div>
    </section>
  );
}

export function CoreAreas({ items }: { items: Item<"programme">[] }) {
  return (
    <section className="section pv-areas" aria-labelledby="areas-title">
      <div className="wrap pv-two">
        <div>
          <p className="kicker">How the work fits together</p>
          <h2 id="areas-title">Five core areas</h2>
          <p className="lede">Every programme covers one or more of these. Use them to find the work closest to your interests.</p>
        </div>
        <ul className="pv-area-list">
          {CORE_AREAS.map((area) => {
            const names = items.filter((p) => p.data.coreAreas.includes(area));
            return (
              <li key={area}>
                <b>{CORE_AREA_LABELS[area]}</b>
                {names.length
                  ? names.map((p, i) => (
                      <span key={p.id}>
                        {i ? ", " : ""}
                        <Link href={`/programmes/${p.slug}`}>{shortNameOf(p.data)}</Link>
                      </span>
                    ))
                  : "No programme yet"}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
