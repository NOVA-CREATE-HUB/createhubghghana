import type { Metadata } from "next";
import { ImageSlot } from "@/components/ui/image-slot";
import { AcronymChapters } from "@/components/site/about/acronym";
import { ArrowButton, V6Page, V6PageHead, V6PhotoRow } from "@/components/site/about-v6/page-head";
import { ValueIcon } from "@/components/site/about-v6/value-icon";
import { CalmNotice } from "@/components/site/calm-notice";
import { findSection, getPage, listItems, plain } from "@/components/site/cms-page";
import { PageSections } from "@/components/site/sections/page-sections";
import { getSettings, pageMetadata } from "@/components/site/site-data";
import { TourMap } from "@/components/site/tour-map/tour-map";
import { listContent, stopIfUnavailable } from "@/lib/public-api";

const PATH = "/about";

/** Facts from docs/CONTENT.md, used when the CMS page lacks a section. */
const FALLBACK = {
  vision:
    "To empower every young Ghanaian with the skills, knowledge, and mindset needed to lead in technology, innovation, and social development.",
  mission: "To deliver world-class education, mentorship, and resources through experiential learning and community-driven initiatives.",
  values: ["Pan-Africanism", "Innovation", "Empowerment", "Sustainability"],
};

const CHAPTERS = [
  {
    id: "c",
    letter: "C",
    word: "Career",
    rest: "",
    body: "We start from where young people want to end up: in work, in further study or running an enterprise of their own. Every programme is judged by whether it moves them closer to that.",
  },
  {
    id: "r",
    letter: "R",
    word: "Readiness",
    rest: "through",
    body: "Being ready means practical skills, confidence and knowing what options exist. CHSSET brings career guidance into senior high schools, so students hear about STEM careers before they choose a path.",
  },
  {
    id: "e1",
    letter: "E",
    word: "Education",
    rest: "",
    body: "We work alongside the school curriculum, not around it. STEMeep gives junior high students hands-on STEM activities that link what they learn in class to the world outside it.",
  },
  {
    id: "a",
    letter: "A",
    word: "Applications",
    rest: "",
    body: "Knowledge becomes useful when it is applied. Students build and present projects, and learn how markets, savings and enterprise work in Ghana through the Ghana Investment Tour.",
  },
  {
    id: "t",
    letter: "T",
    word: "Technology",
    rest: "",
    body: "AI, robotics, coding and practical tech skills run through the programmes. CREATE Labs, a planned network of community labs, will add drones, IoT devices and AI tools with routes into work.",
  },
  {
    id: "e2",
    letter: "E",
    word: "Empowerment",
    rest: "",
    body: "Leadership and mentorship close the loop. RAU-PAM builds Pan-African identity and leadership through debates, cultural exchange and community action, so young people think continentally and act locally.",
  },
];

const BIBIANI = [
  { id: "bibiani", title: "CREATE Hub Ghana", town: "Bibiani", region: "Western North", lat: 6.463, lng: -2.319, visitDate: null, studentsReached: null, verified: true, isDemo: false },
];

export async function generateMetadata(): Promise<Metadata> {
  const { item } = await getPage("about");
  return pageMetadata({
    title: item?.data.title || "About us",
    description: item?.data.summary || "Who CREATE Hub Ghana is, what CREATE stands for, and our vision, mission and values.",
    path: PATH,
    seo: item?.data.seo,
    media: item?.media,
  });
}

export default async function AboutPage() {
  const [{ item, unavailable }, team, settings] = await Promise.all([getPage("about"), listContent("team_member"), getSettings()]);
  stopIfUnavailable(unavailable, team.unavailable);
  const sections = item?.data.sections ?? [];
  const vision = findSection(sections, "rich_text", "vision", /vision/i);
  const mission = findSection(sections, "rich_text", "mission", /mission/i);
  const values = findSection(sections, "rich_text", "values", /values/i);
  const intro = findSection(sections, "rich_text", "intro", /who we are/i);
  const used = new Set([vision?.id, mission?.id, values?.id, intro?.id]);
  const rest = sections.filter((s) => !used.has(s.id));
  const valueList = listItems(values?.body);

  return (
    <V6Page>
      <V6PageHead
        kicker="About us"
        title={item?.data.title || "About CREATE Hub Ghana"}
        lead={item?.data.summary || "A not-for-profit, youth-focused organisation in Bibiani, Western North."}
        isDemo={item?.isDemo}
      >
        {unavailable ? (
          <div className="av6-notice">
            <CalmNotice what="the latest version of this page" />
          </div>
        ) : null}
        <V6PhotoRow
          photos={[
            { src: "/v6/photos/impact-girls-sm.webp", alt: "Two schoolgirls in uniform talking on their campus" },
            { src: "/v6/photos/labs-drone-sm.webp", alt: "A young woman assembling a drone at a workbench" },
            { src: "/v6/photos/commit-schoolgirl-sm.webp", alt: "A schoolgirl carrying her bag and exercise book" },
          ]}
        />
      </V6PageHead>

      <section aria-labelledby="acronym-title" className="section">
        <div className="wrap">
          <p className="kicker">What CREATE stands for</p>
          <h2 id="acronym-title" className="h2">
            Six letters, one promise
          </h2>
          <p className="lede av6-sub">
            Career Readiness through Education, Applications, Technology, and Empowerment. Each letter is a part of how we work.
          </p>
          <AcronymChapters chapters={CHAPTERS} />
        </div>
      </section>

      <section aria-label="Vision and mission" className="section av6-band">
        <div className="wrap vm">
          {[
            { label: vision?.heading || "Our vision", text: plain(vision?.body) || FALLBACK.vision },
            { label: mission?.heading || "Our mission", text: plain(mission?.body) || FALLBACK.mission },
          ].map((q) => (
            <figure key={q.label}>
              <figcaption className="kicker">{q.label}</figcaption>
              <blockquote className="statement">{q.text}</blockquote>
            </figure>
          ))}
        </div>
      </section>

      <section aria-labelledby="values-title" className="section">
        <div className="wrap">
          <p className="kicker">What guides us</p>
          <h2 id="values-title" className="h2">
            {values?.heading || "Our values"}
          </h2>
          <ul className="values">
            {(valueList.length ? valueList : FALLBACK.values).map((v) => (
              <li key={v} className="value">
                <span className="value-ic" aria-hidden="true">
                  <ValueIcon name={v} />
                </span>
                {v}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {team.items.length ? (
        <section aria-labelledby="team-title" className="section-tight">
          <div className="wrap">
            <p className="kicker">The people behind it</p>
            <h2 id="team-title" className="h2">
              The team
            </h2>
            <ul className="team">
              {team.items.map((m) => (
                <li key={m.id}>
                  <ImageSlot media={m.data.photoMediaId ? m.media[m.data.photoMediaId] : null} seed={m.slug} ratio="1 / 1" />
                  <p className="name">{m.data.title}</p>
                  <p className="role">{m.data.role}</p>
                  {m.data.bio ? <p>{m.data.bio}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="where-title" className="section av6-band">
        <div className="wrap find">
          <div>
            <p className="kicker">Where we are</p>
            <h2 id="where-title" className="h2">
              Find us in Bibiani
            </h2>
            <dl className="where-list">
              <div>
                <dt>Address</dt>
                <dd>
                  <address className="not-italic">
                    {settings.addressLines.map((l) => (
                      <span key={l} className="block">
                        {l}
                      </span>
                    ))}
                  </address>
                </dd>
              </div>
              <div>
                <dt>Reach</dt>
                <dd>Our base is in Bibiani, in the Western North Region. The CHSSET tour takes our work to schools in other regions.</dd>
              </div>
            </dl>
            <div className="actions">
              <ArrowButton href="/contact">Contact us</ArrowButton>
            </div>
          </div>
          <figure className="find-map">
            <TourMap stops={BIBIANI} quiet label="Map of Ghana marking Bibiani, Western North" />
            <figcaption>Bibiani, Western North Region</figcaption>
          </figure>
        </div>
      </section>

      <PageSections sections={rest} media={item?.media ?? {}} />
    </V6Page>
  );
}
