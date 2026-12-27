import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Audience } from "@create/contract";
import "@/components/site/home-v6/home-v6.css";
import "@/components/site/involve-v6/involve.css";
import { CalmNotice } from "@/components/site/calm-notice";
import { getPage } from "@/components/site/cms-page";
import { PartnershipForm, SchoolInterestForm, StudentApplicationForm, VolunteerForm } from "@/components/site/forms/public-forms";
import { applyingProgrammes, schoolProgrammes } from "@/components/site/programme-options";
import { PageSections } from "@/components/site/sections/page-sections";
import { pageMetadata } from "@/components/site/site-data";
import { getSingleton, stopIfUnavailable } from "@/lib/public-api";

const PATH = "/get-involved";

export async function generateMetadata(): Promise<Metadata> {
  const { item } = await getPage("get-involved");
  return pageMetadata({
    title: item?.data.title || "Get involved",
    description: item?.data.summary || "Four ways to take part: apply as a student, bring a programme to your school, volunteer, or partner with us.",
    path: PATH,
    seo: item?.data.seo,
    media: item?.media,
  });
}

type Pathway = {
  id: "students" | "schools" | "volunteers" | "partners";
  audience: Audience;
  label: string;
  title: string;
  lead: string;
  offers: string[];
  needs: string[];
};

const PATHWAYS: Pathway[] = [
  {
    id: "students",
    audience: "students",
    label: "Students",
    title: "Apply to a programme",
    lead: "Join a programme that fits your stage, from junior high school to after school.",
    offers: ["Hands-on STEM, coding and robotics", "Career guidance and mentors", "Enterprise and money skills"],
    needs: ["A few sentences on why you want to join", "If you are under 18, a parent or guardian's agreement"],
  },
  {
    id: "schools",
    audience: "schools",
    label: "Schools",
    title: "Bring CHSSET or STEMeep to your school",
    lead: "Ask for a tour visit or hands-on STEM activities for your students.",
    offers: ["Technology demonstrations and workshops", "Career talks for students", "Support to start a CREATE Club"],
    needs: ["A contact person at the school", "A rough idea of how many students would take part"],
  },
  {
    id: "volunteers",
    audience: "volunteers",
    label: "Volunteers",
    title: "Give your time and skills",
    lead: "Mentor students, run a session or help at a tour stop or workshop.",
    offers: ["Roles matched to your skills and region", "Time with young people who want to learn"],
    needs: ["Your areas of interest", "When you are usually free"],
  },
  {
    id: "partners",
    audience: "partners",
    label: "Partners",
    title: "Partner with us",
    lead: "Fund a programme, sponsor an event, give equipment or help build CREATE Labs.",
    offers: ["Recognition on our partner wall once you approve it", "Reports on what your support made possible"],
    needs: ["What your organisation would like to support"],
  },
];

const PHOTOS = [
  ["strip-students", "Two students concentrating on a shared screen"],
  ["classroom-laptop", "Two pupils working together on a laptop in a classroom"],
  ["labs-drone", "A young woman assembling a drone at a workbench"],
] as const;

const EXTRA_LINKS: Partial<Record<Pathway["id"], { href: string; label: string }>> = {
  students: { href: "/programmes", label: "Compare the programmes first" },
  partners: { href: "/partners", label: "See our sponsor and partners" },
};

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function List({ items, hollow = false }: { items: string[]; hollow?: boolean }) {
  return (
    <ul className={hollow ? "gi-list hollow" : "gi-list"}>
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

function PathwaySection({ p, n, body, form }: { p: Pathway; n: number; body: string; form: ReactNode }) {
  const extra = EXTRA_LINKS[p.id];
  return (
    <section id={p.id} aria-labelledby={`${p.id}-title`} className="gi-path">
      <div className="gi-grid">
        <div className="gi-copy">
          <p className="kicker">
            <span className="gi-num" aria-hidden="true">
              {String(n).padStart(2, "0")}
            </span>
            {p.label}
          </p>
          <h2 id={`${p.id}-title`}>{p.title}</h2>
          <p>{body}</p>
          <div>
            <h3>What you get</h3>
            <List items={p.offers} />
          </div>
          <div>
            <h3>What we need from you</h3>
            <List items={p.needs} hollow />
          </div>
          {extra ? (
            <Link className="text-link self-start" href={extra.href}>
              {extra.label}
              <Arrow />
            </Link>
          ) : null}
        </div>
        <div className="gi-card">{form}</div>
      </div>
    </section>
  );
}

export default async function GetInvolvedPage() {
  const [{ item, unavailable }, home, applying, schools] = await Promise.all([
    getPage("get-involved"),
    getSingleton("homepage"),
    applyingProgrammes(),
    schoolProgrammes(),
  ]);
  stopIfUnavailable(unavailable, home.unavailable);
  const bodies = new Map((home.data?.pathways ?? []).map((p) => [p.audience, p.body]));
  const extra = (item?.data.sections ?? []).filter((s) => s.kind !== "form" && s.id !== "ways");

  const forms: Record<Pathway["id"], ReactNode> = {
    students: <StudentApplicationForm id="students" programmes={applying} />,
    schools: <SchoolInterestForm id="schools" programmes={schools} />,
    volunteers: <VolunteerForm id="volunteers" />,
    partners: <PartnershipForm id="partners" />,
  };

  return (
    <>
      <div className="v6 gi">
        <section className="pg-intro" aria-labelledby="gi-title">
          <div className="wrap">
            <p className="kicker">Four ways to take part</p>
            <h1 id="gi-title">{item?.data.title || "Get involved"}</h1>
            <p className="lede">{item?.data.summary || "Choose the route that fits you. Each one has its own short form."}</p>
            {unavailable ? (
              <div className="notice">
                <CalmNotice what="the latest version of this page" />
              </div>
            ) : null}
            <div className="photo-row gi-photos">
              {PHOTOS.map(([f, alt]) => (
                <figure key={f}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/v6/photos/${f}-sm.webp`} alt={alt} loading="lazy" />
                </figure>
              ))}
            </div>
            <nav aria-label="Ways to take part" className="gi-nav">
              <ul>
                {PATHWAYS.map((p) => (
                  <li key={p.id}>
                    <a href={`#${p.id}`}>
                      <b>{p.label}</b>
                      <small>{p.title}</small>
                      <span className="arrow-btn" aria-hidden="true">
                        <Arrow />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </section>

        <div className="gi-paths">
          <div className="wrap">
            {PATHWAYS.map((p, i) => (
              <PathwaySection key={p.id} p={p} n={i + 1} body={bodies.get(p.audience) || p.lead} form={forms[p.id]} />
            ))}
          </div>
        </div>
      </div>

      <PageSections sections={extra} media={item?.media ?? {}} />
    </>
  );
}
