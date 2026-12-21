import type { Metadata } from "next";
import Link from "next/link";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { DownloadList, reportRow } from "@/components/site/downloads";
import { StatTable } from "@/components/site/impact";
import { Arrow, IvHead, IvPage, IvPhotos } from "@/components/site/impact-v6/parts";
import { StorySpreads } from "@/components/site/stories";
import { pageMetadata } from "@/components/site/site-data";
import { shortNameOf } from "@/components/site/view";
import { listContent } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "Impact",
  description: "Our figures with their sources and verification status, beneficiary stories told with consent, and project reports to download.",
  path: "/impact",
});

export default async function ImpactPage() {
  const [stats, stories, reports, programmes] = await Promise.all([
    listContent("impact_stat"),
    listContent("story"),
    listContent("report"),
    listContent("programme"),
  ]);
  const programmeNames = new Map(programmes.items.map((p) => [p.id, shortNameOf(p.data)]));
  const overall = stats.items.filter((s) => !s.data.programmeId);
  const perProgramme = stats.items.filter((s) => s.data.programmeId);
  const verified = stats.items.filter((s) => s.data.verified).length;

  return (
    <IvPage>
      <IvHead
        kicker="Our impact"
        title="What we have done, and how we know"
        lead="The people our programmes reached. Every figure shows where it comes from and whether we have checked it."
      >
        <nav aria-label="On this page" className="iv-jump">
          <a className="text-link" href="#figures">
            Figures <Arrow />
          </a>
          <a className="text-link" href="#stories">
            Stories <Arrow />
          </a>
          <a className="text-link" href="#reports">
            Reports <Arrow />
          </a>
        </nav>
        <IvPhotos
          photos={[
            ["impact-girls", "Two schoolgirls in uniform talking on their campus"],
            ["stemeep-circuit", "Hands wiring a circuit board during a STEM session"],
            ["raupam-students", "Students in school uniform at a programme session"],
          ]}
        />
      </IvHead>

      <section id="figures" aria-labelledby="figures-title" className="section" style={{ scrollMarginTop: 24 }}>
        <div className="wrap">
          <p className="kicker">Figures</p>
          <div className="split">
            <h2 id="figures-title" className="iv-h2">
              Our figures and how we check them
            </h2>
            <div>
              <p className="iv-sub">
                {stats.items.length
                  ? `${verified} of ${stats.items.length} figures are verified.`
                  : "Figures will appear here once they are published."}{" "}
                The rest come from our earlier website and are being checked against school records.
              </p>
              <div className="iv-legend">
                <span>
                  <span className="iv-dot" aria-hidden="true" /> Verified: checked against records, with the date
                </span>
                <span>
                  <span className="iv-dot hollow" aria-hidden="true" /> Pending verification: published as claimed, not yet confirmed
                </span>
              </div>
            </div>
          </div>
          {stats.unavailable ? <CalmNotice what="our figures" className="iv-notice" /> : null}
          {overall.length ? <StatTable stats={overall} caption="Overall figures" /> : null}
          {perProgramme.length ? (
            <>
              <h3 className="iv-h3">By programme</h3>
              <p className="iv-sub">
                These programme figures are larger than the overall ones above, and the two sets don&apos;t yet agree. We show both, unverified, until
                they are checked.
              </p>
              <StatTable stats={perProgramme} caption="Figures by programme" programmes={programmeNames} />
            </>
          ) : null}
        </div>
      </section>

      <section id="stories" aria-labelledby="stories-title" className="section iv-band" style={{ scrollMarginTop: 24 }}>
        <div className="wrap">
          <p className="kicker">Stories</p>
          <div className="section-head">
            <div className="iv-stack">
              <h2 id="stories-title" className="iv-h2">
                Told with consent
              </h2>
              <p className="iv-sub">Told by students, teachers and schools who agreed to share them. We never publish a story without recorded consent.</p>
            </div>
            <Link className="text-link" href="/stories">
              All stories <Arrow />
            </Link>
          </div>
          {stories.unavailable ? <CalmNotice what="stories" /> : null}
          {stories.items.length ? <StorySpreads stories={stories.items} /> : <EmptyState>Stories will appear here as they are written with the people in them.</EmptyState>}
        </div>
      </section>

      <section id="reports" aria-labelledby="reports-title" className="section" style={{ scrollMarginTop: 24 }}>
        <div className="wrap">
          <p className="kicker">Reports</p>
          <h2 id="reports-title" className="iv-h2" style={{ marginBottom: 28 }}>
            Project and impact reports
          </h2>
          {reports.unavailable ? <CalmNotice what="reports" /> : null}
          <DownloadList rows={reports.items.map(reportRow)} empty="Project and impact reports will be published here." />
        </div>
      </section>
    </IvPage>
  );
}
