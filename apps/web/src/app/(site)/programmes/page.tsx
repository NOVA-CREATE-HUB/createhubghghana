import type { Metadata } from "next";
import { CalmNotice } from "@/components/site/calm-notice";
import { pageMetadata } from "@/components/site/site-data";
import { CoreAreas, HelpChoosing, ProgrammeGrid } from "@/components/site/programmes-v6/list";
import { FlipHero, type FlipSlide } from "@/components/site/programmes-v6/flip-hero";
import { programmePhotoList } from "@/components/site/programme-photos";
import { audienceLabel, isPlanned, shortNameOf } from "@/components/site/view";
import { PageV6 } from "@/components/site/programmes-v6/ui";
import { listContent, stopIfUnavailable } from "@/lib/public-api";

const TITLE = "Programmes";
const LEAD =
  "Five programmes, each for a different stage: from junior high school students to schools, young adults and whole communities. Pick one to see who it is for and how to take part.";

export const metadata: Metadata = pageMetadata({
  title: TITLE,
  description: "CHSSET, STEMeep, RAU-PAM, the Ghana Investment Tour and the planned CREATE Labs: who each programme is for and how to take part.",
  path: "/programmes",
});

export default async function ProgrammesPage() {
  const { items, unavailable } = await listContent("programme");
  stopIfUnavailable(unavailable);
  const slides: FlipSlide[] = items.map((p) => {
    const hero = p.data.heroMediaId ? p.media[p.data.heroMediaId] : null;
    return {
      slug: p.slug,
      name: shortNameOf(p.data),
      title: p.data.title,
      summary: p.data.summary,
      who: audienceLabel(p.data) || "Open to all",
      src: hero ? hero.url : programmePhotoList(p)[0].src,
      planned: isPlanned(p),
      sample: p.isDemo,
    };
  });

  return (
    <PageV6>

      {slides.length ? (
        <div className="wrap">
          <FlipHero slides={slides} heading={TITLE} />
        </div>
      ) : (
        <header className="pv-head">
          <div className="wrap">
            <h1>{TITLE}</h1>
            <p className="lede">{LEAD}</p>
          </div>
        </header>
      )}

      <section aria-label="All programmes" className={slides.length ? "pv-list pv-list-after" : "pv-list"}>
        <div className="wrap">
          {unavailable ? <CalmNotice what="programmes" /> : null}
          {items.length ? <ProgrammeGrid items={items} /> : null}
          {!items.length && !unavailable ? <p className="pv-empty">Programmes will appear here once they are published.</p> : null}
        </div>
      </section>

      {items.length ? <CoreAreas items={items} /> : null}
      <HelpChoosing />
    </PageV6>
  );
}
