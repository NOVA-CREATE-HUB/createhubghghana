import type { Metadata } from "next";
import { CalmNotice } from "@/components/site/calm-notice";
import { pageMetadata } from "@/components/site/site-data";
import { CoreAreas, HelpChoosing, ProgrammeGrid } from "@/components/site/programmes-v6/list";
import { Crumbs, PageV6 } from "@/components/site/programmes-v6/ui";
import { listContent } from "@/lib/public-api";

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

  return (
    <PageV6>
      <header className="pv-head">
        <div className="wrap">
          <Crumbs trail={[{ href: "/", label: "Home" }, { label: TITLE }]} />
          <p className="kicker">What we run</p>
          <h1>{TITLE}</h1>
          <p className="lede">{LEAD}</p>
        </div>
      </header>

      <section aria-label="All programmes" className="pv-list">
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
