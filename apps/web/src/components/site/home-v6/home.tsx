import Link from "next/link";
import type { ReactNode } from "react";
import type { HomepagePayload } from "@create/contract";
import type { Item } from "@/lib/public-api";
import { shortNameOf } from "@/components/site/view";
import { GHANA_DOTS, GHANA_PROJ, VISUALS } from "./art";
import { FeaturedCarousel, OrbitBox, type Slide } from "./client";
import "./home-v6.css";

/*
  Home page, v6 design. Copy, programmes, stats, partners, pathways and tour stops come from the CMS;
  the photos, orbit art and dot visuals are design assets. Left-aligned text, photos run the full width.
*/

const P = "/v6/photos";

/** Design photo per programme, used until the programme has its own hero image in the CMS. */
const PHOTO: Record<string, string> = {
  chsset: "chsset-auditorium",
  stemeep: "stemeep-circuit",
  "rau-pam": "raupam-students",
  "ghana-investment-tour": "invest-laptop",
  "create-labs": "labs-drone",
};
const VISUAL: Record<string, string> = { chsset: "chsset", stemeep: "stemeep", "rau-pam": "raupam", "ghana-investment-tour": "invest", "create-labs": "labs" };
const TAG: Record<string, string> = { chsset: "Senior high", stemeep: "Junior high", "rau-pam": "Young leaders" };
const RING_SUB: Record<string, string> = {
  chsset: "Summit &amp; exhibition tour",
  stemeep: "Robotics and coding",
  "rau-pam": "Pan-African leadership",
  "ghana-investment-tour": "Money and enterprise",
  "create-labs": "Planned innovation labs",
};
const RING_ICON: [string, string][] = [
  ["", '<path d="M4 5h16v10H4zM4 11h16M7 18v2M17 18v2M4 15v3h16v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'],
  ["g", '<path d="M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
  ["n", '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" fill="none" stroke="currentColor" stroke-width="1.6"/>'],
  ["g", '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'],
  ["", '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'],
];
const RING_PHOTOS = ["classroom-laptop-sm", "labs-drone-sm", "raupam-students-sm"];

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Btn({ href, children, gold, onDark }: { href: string; children: ReactNode; gold?: boolean; onDark?: boolean }) {
  return (
    <Link className={`btn${gold ? " btn-gold" : ""}${onDark ? " btn-on-dark" : ""}`} href={href}>
      <span className="bi" aria-hidden="true">
        <Arrow />
      </span>
      <span className="bl">{children}</span>
    </Link>
  );
}

function photoOf(p: Item<"programme">) {
  const media = p.data.heroMediaId ? p.media[p.data.heroMediaId] : null;
  if (media) return { img: media.url, imgSm: undefined };
  const f = PHOTO[p.slug] ?? "classroom-laptop";
  return { img: `${P}/${f}.webp`, imgSm: `${P}/${f}-sm.webp` };
}

/** Colour the last two words of the CMS heading, like the design's two-tone headline. */
function TwoTone({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  if (words.length < 4) return <>{text}</>;
  return (
    <>
      <span>{words.slice(0, -2).join(" ")}</span> <span className="l2">{words.slice(-2).join(" ")}</span>
    </>
  );
}

function Orbit({ programmes, stat }: { programmes: Item<"programme">[]; stat?: Item<"impact_stat"> }) {
  const progs = programmes.slice(0, 5);
  const panels: string[] = [];
  let photo = 0;
  progs.forEach((p, k) => {
    const [tone, icon] = RING_ICON[k % RING_ICON.length];
    const name = shortNameOf(p.data).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    panels.push(`<div class="f"><span class="ic ${tone}"><svg viewBox="0 0 24 24">${icon}</svg></span><span><b>${name}</b><small>${RING_SUB[p.slug] ?? "Programme"}</small></span></div>`);
    if ((k === 0 || k === 1 || k === 3) && photo < RING_PHOTOS.length) panels.push(`<div class="f ph"><img src="${P}/${RING_PHOTOS[photo++]}.webp" alt=""></div>`);
  });
  const R = 268;
  const DY = [-6, 22, -26, 10, -14, 26, -22, 4];
  const ring = panels
    .map((front, k) => `<div class="oh-p" style="transform:rotateY(${(360 / panels.length) * k}deg) translateZ(${R}px) translateY(${DY[k % 8]}px)">${front}<div class="b"></div></div>`)
    .join("");
  return (
    <OrbitBox>
      <div className="oh-stage" aria-hidden="true">
        <div className="oh-disc" />
        <div className="oh-3d">
          <div className="oh-world">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="oh-person" src={`${P}/hero-student.webp`} width={1000} height={1098} alt="" fetchPriority="high" />
            <div className="oh-ringwrap">
              <div className="oh-orb">
                <div className="oh-line" />
                {/* Static, trusted markup built above from CMS names (escaped) and design assets. */}
                <div className="oh-spin" dangerouslySetInnerHTML={{ __html: ring }} />
              </div>
            </div>
          </div>
        </div>
        <div className="oh-card oh-card-l">
          <span className="oh-route">
            <b />
            <b />
            <b />
            <b />
          </span>
          <h4>Bring CHSSET to your school.</h4>
          <p>Tech demos, career talks and workshops.</p>
        </div>
        {stat ? (
          <div className="oh-card oh-card-r">
            <span className="oh-faces">
              {[1, 2, 3].map((f) => (
                <i key={f} style={{ backgroundImage: `url(${P}/face-${f}.webp)` }} />
              ))}
              <i className="plus">+</i>
            </span>
            <h4>
              {stat.data.value.toLocaleString("en-GB")}
              {stat.data.suffix} {stat.data.title.toLowerCase()}.
            </h4>
            <p>{stat.data.verified ? "Verified figure." : "Figure pending verification."}</p>
          </div>
        ) : null}
        <div className="oh-badge">
          <svg viewBox="0 0 140 140">
            <defs>
              <path id="badge-c" d="M70 70m-55 0a55 55 0 1 1 110 0a55 55 0 1 1-110 0" />
            </defs>
            <text textLength="342" lengthAdjust="spacingAndGlyphs">
              <textPath href="#badge-c">CAREER READINESS · EDUCATION · APPLICATIONS · TECHNOLOGY · EMPOWERMENT ·</textPath>
            </text>
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/v6/logo.webp" alt="" />
        </div>
      </div>
      <p className="sr-only">Photo: a student looking up through a virtual reality headset, circled by cards for our programmes.</p>
    </OrbitBox>
  );
}

function project(lat: number, lng: number) {
  return {
    x: GHANA_PROJ.scale * ((lng * Math.PI) / 180) + GHANA_PROJ.tx,
    y: GHANA_PROJ.ty - GHANA_PROJ.scale * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)),
  };
}

function tagOf(p: Item<"programme">): { label: string; cls: string } {
  if (p.isDemo) return { label: "Sample", cls: " tag-sample" };
  if (p.data.programmeStatus === "planned") return { label: "Planned", cls: " tag-planned" };
  return { label: TAG[p.slug] ?? "Programme", cls: "" };
}

function ProgrammeCard({ p, wide }: { p: Item<"programme">; wide: boolean }) {
  const v = VISUALS[VISUAL[p.slug] ?? ""];
  const tag = tagOf(p);
  return (
    <Link className={`card${wide ? " card-wide" : ""}`} href={`/programmes/${p.slug}`} aria-labelledby={`c-${p.slug}`}>
      <div className="card-visual">
        {p.slug === "chsset" ? <span className="v-note">Sample route</span> : null}
        {v ? <svg className="dot-visual" viewBox={v.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: v.inner }} /> : null}
      </div>
      <div className="card-body">
        <span className={`tag${tag.cls}`}>{tag.label}</span>
        <h3 id={`c-${p.slug}`}>{shortNameOf(p.data)}</h3>
        <p className="desc">{p.data.summary}</p>
        <div className="card-foot">
          <span aria-hidden="true">Learn more</span>
          <span className="arrow-btn">
            <Arrow />
          </span>
        </div>
      </div>
    </Link>
  );
}

function PartnerCell({ p }: { p: Item<"partner"> }) {
  const logo = p.data.logoMediaId ? p.media[p.data.logoMediaId] : null;
  if (!logo)
    return (
      <li className="pcell pcell-text">
        <span>{p.data.title}</span>
      </li>
    );
  return (
    <li className="pcell">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo.url} alt={p.data.title} loading="lazy" />
    </li>
  );
}

function WhereWeWork({ stops }: { stops: Item<"tour_stop">[] }) {
  const pts = stops.filter((s) => s.data.lat != null && s.data.lng != null).map((s) => ({ ...project(s.data.lat as number, s.data.lng as number), s }));
  const home = pts.find((p) => p.s.data.town === "Bibiani");
  const route = home ? [home, ...pts.filter((p) => p !== home), home] : pts;
  return (
    <section className="section where" aria-labelledby="where-h">
          <div className="wrap where-grid">
            <figure className="where-map">
              <svg viewBox={GHANA_DOTS.viewBox} role="img" aria-label="Map of Ghana with Bibiani and the CHSSET tour stops marked">
                <g dangerouslySetInnerHTML={{ __html: GHANA_DOTS.dots }} />
                {route.length > 1 ? (
                  <polyline
                    points={route.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
                    fill="none"
                    stroke="#F2B630"
                    strokeWidth="3"
                    strokeDasharray="2 9"
                    strokeLinecap="round"
                  />
                ) : null}
                {pts
                  .filter((p) => p !== home)
                  .map((p) => (
                    <g key={p.s.id}>
                      <circle cx={p.x} cy={p.y} r="9" fill="#161138" />
                      <circle cx={p.x} cy={p.y} r="5.5" fill="#F2B630" />
                    </g>
                  ))}
                {home ? (
                  <g>
                    <circle cx={home.x} cy={home.y} r="34" fill="#04B19A" opacity=".18" />
                    <circle cx={home.x} cy={home.y} r="13" fill="#161138" />
                    <circle cx={home.x} cy={home.y} r="8" fill="#5FE3CF" />
                    <text x={home.x - 26} y={home.y + 8} textAnchor="end" className="tm" style={{ fontSize: 30 }}>
                      Bibiani
                    </text>
                  </g>
                ) : null}
              </svg>
              {stops.some((s) => s.isDemo || !s.data.verified) ? (
                <figcaption>
                  <span className="dot-gold" aria-hidden="true" />
                  Tour stops are sample data
                </figcaption>
              ) : null}
            </figure>
            <div>
              <p className="kicker">Where we work</p>
              <h2 id="where-h">Rooted in Bibiani, touring Ghana.</h2>
              <dl className="where-list">
                <div>
                  <dt>Head office</dt>
                  <dd>Dk Koranye Avenue, Bibiani, Western North</dd>
                </div>
                <div>
                  <dt>CHSSET tour</dt>
                  <dd>{pts.length ? `${pts.map((p) => p.s.data.town).join(", ")}` : "Senior high schools across the regions"}</dd>
                </div>
                <div>
                  <dt>Partner schools</dt>
                  <dd>Listed here once confirmed</dd>
                </div>
                <div>
                  <dt>CREATE Labs</dt>
                  <dd>Planned community innovation labs</dd>
                </div>
              </dl>
              <div className="actions" style={{ marginTop: 28 }}>
                <Btn href="/programmes/chsset">Read about CHSSET</Btn>
              </div>
            </div>
          </div>
        </section>
  );
}

export type HomeV6Props = {
  hero?: HomepagePayload["hero"];
  pathways: HomepagePayload["pathways"];
  heading: (key: "programmes" | "impact" | "partners" | "tour_map" | "pathways") => string;
  show: { programmes: boolean; impact: boolean; partners: boolean; tour: boolean; pathways: boolean };
  programmes: Item<"programme">[];
  stats: Item<"impact_stat">[];
  partners: Item<"partner">[];
  stops: Item<"tour_stop">[];
  /** CMS blocks that keep their own layout (events, stories, news), placed before "Where we work". */
  extra?: ReactNode;
  notice?: ReactNode;
};

export function HomeV6({ hero, pathways, heading, show, programmes, stats, partners, stops, extra, notice }: HomeV6Props) {
  const withLogo = partners.filter((p) => p.data.logoMediaId && p.media[p.data.logoMediaId]);
  const studentsStat = stats.find((s) => s.slug === "students-empowered") ?? stats[0];
  const slides: Slide[] = programmes.map((p) => ({
    id: p.slug,
    name: shortNameOf(p.data),
    heading: p.data.title,
    text: p.data.summary,
    href: `/programmes/${p.slug}`,
    cta: `About ${shortNameOf(p.data)}`,
    sample: p.isDemo,
    ...photoOf(p),
  }));

  return (
    <div className="v6">
      <section className="oh" aria-labelledby="hero-title">
        <div className="wrap oh-grid">
          <div className="oh-copy">
            {hero?.eyebrow ? <p className="kicker">{hero.eyebrow}</p> : null}
            <h1 id="hero-title">
              <TwoTone text={hero?.heading || "Practical tech, enterprise and leadership skills for young Ghanaians"} />
            </h1>
            {hero?.subheading ? <p className="lede">{hero.subheading}</p> : null}
            <div className="actions">
              <Btn href={hero?.primaryCta.href || "/programmes"}>{hero?.primaryCta.label || "Find a programme"}</Btn>
              {hero?.secondaryCta?.href ? (
                <Btn href={hero.secondaryCta.href} gold>
                  {hero.secondaryCta.label}
                </Btn>
              ) : null}
            </div>
            {withLogo.length ? (
              <p className="oh-backers">
                <span className="oh-logos" aria-hidden="true">
                  {withLogo.slice(0, 4).map((p) => (
                    <i key={p.id} style={{ backgroundImage: `url(${p.media[p.data.logoMediaId as string].url})` }} />
                  ))}
                </span>
                <span>
                  Supported by {withLogo.slice(0, 3).map((p) => p.data.title).join(", ")} <Link href="/partners">and more partners</Link>.
                </span>
              </p>
            ) : null}
            {notice}
          </div>
          <Orbit programmes={programmes} stat={studentsStat} />
        </div>
      </section>

      <section className="section about-home" id="about" aria-labelledby="about-h">
        <div className="wrap">
          <p className="kicker">About us</p>
          <div className="split">
            <h2 id="about-h" className="two-tone">
              <span>CREATE Hub</span> <span className="l2">Ghana</span>
            </h2>
            <div className="split-copy">
              <p className="intro">CREATE Hub Ghana is a not-for-profit, youth-focused organisation supported by a sponsoring institution.</p>
              <p>
                It empowers young people through practical education, technology, innovation, entrepreneurship and economic literacy, with a focus on
                expanding access to opportunities.
              </p>
            </div>
          </div>
          <div className="photo-row">
            {[
              ["classroom-laptop", "Two pupils working together on a laptop in a classroom"],
              ["labs-drone", "A young woman assembling a drone at a workbench"],
              ["strip-students", "Two students concentrating on a shared screen"],
            ].map(([f, alt]) => (
              <figure key={f}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${P}/${f}-sm.webp`} alt={alt} loading="lazy" />
              </figure>
            ))}
          </div>
          <div className="split split-low">
            <p className="statement statement-lg">
              Young people deserve <span className="tt">practical routes into work.</span>
            </p>
            <div className="split-copy">
              <p>
                We bring STEM, technology and enterprise skills to students and schools, so more of them can start building the future they want. Our
                mission is to deliver world-class education, mentorship and resources through experiential learning and community-driven initiatives.
              </p>
              <div className="actions">
                <Btn href="/about">Our story</Btn>
              </div>
            </div>
          </div>
        </div>
      </section>

      {show.programmes ? <FeaturedCarousel slides={slides} /> : null}

      {show.programmes ? (
        <section className="section" id="programmes" aria-labelledby="prog-h">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="kicker">What we do</p>
                <h2 id="prog-h">{heading("programmes")}</h2>
              </div>
              <Link className="text-link" href="/programmes">
                All programmes <Arrow />
              </Link>
            </div>
            <div className="bento">
              {programmes.map((p, k) => (
                <ProgrammeCard key={p.id} p={p} wide={k === 0} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="commit" aria-labelledby="commit-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="bg" src={`${P}/commit-schoolgirl.webp`} srcSet={`${P}/commit-schoolgirl-sm.webp 800w, ${P}/commit-schoolgirl.webp 2000w`} sizes="100vw" alt="" loading="lazy" />
        <div className="wrap">
          <h2 className="kicker" id="commit-h">
            Our commitments
          </h2>
          <p className="statement">
            Driven by purpose. Focused on young people. Fuelled by opportunity. CREATE Hub Ghana exists to prepare Ghana’s next generation for work and
            enterprise.
          </p>
        </div>
      </section>

      {show.impact && stats.length ? (
        <section className="impact" id="impact" aria-labelledby="impact-h">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="bg" src={`${P}/impact-girls.webp`} srcSet={`${P}/impact-girls-sm.webp 800w, ${P}/impact-girls.webp 2000w`} sizes="100vw" alt="" loading="lazy" />
          <div className="wrap">
            <h2 className="kicker" id="impact-h">
              {heading("impact")}
            </h2>
            <dl className="stats">
              {stats.slice(0, 4).map((s) => (
                <div key={s.id}>
                  <dt>{s.data.title}</dt>
                  <dd className="num">
                    {s.data.value.toLocaleString("en-GB")}
                    {s.data.suffix}
                  </dd>
                  <dd className="pending">{s.data.verified ? "Verified" : "Pending verification"}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      ) : null}

      {show.partners && partners.length ? (
        <section className="section" aria-labelledby="trust-h">
          <div className="wrap">
            <p className="kicker">Trusted by</p>
            <div className="section-head">
              <h2 id="trust-h">{heading("partners")}</h2>
              <Link className="text-link" href="/partners">
                Partner with us <Arrow />
              </Link>
            </div>
            <ul className="pgrid">
              {partners.map((p) => (
                <PartnerCell key={p.id} p={p} />
              ))}
            </ul>
            {partners.some((p) => !p.data.approved) ? (
              <p className="note">Partners listed on our current website. Each partner’s approval is being confirmed before launch.</p>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="section involve" id="get-involved" aria-labelledby="inv-h">
        <div className="wrap">
          <p className="kicker">Join our mission</p>
          <div className="split">
            <h2 id="inv-h" className="two-tone">
              <span>Get</span> <span className="l2">involved</span>
            </h2>
            <div className="split-copy">
              <p className="statement">
                CREATE Hub Ghana opens doors for young people. This work depends on students, schools, volunteers and partners who share the goal.
              </p>
              {show.pathways && pathways.length ? (
                <div className="pathways">
                  {pathways.map((p) => (
                    <Link key={p.audience} href={p.link.href || "/get-involved"}>
                      <b>{p.title}</b>
                      <small>{p.body}</small>
                      <span className="arrow-btn">
                        <Arrow />
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="actions">
                  <Btn href="/get-involved#schools" gold>
                    Book a school visit
                  </Btn>
                  <Btn href="/get-involved#volunteers">Volunteer with us</Btn>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {extra}

      {show.tour ? <WhereWeWork stops={stops} /> : null}
    </div>
  );
}
