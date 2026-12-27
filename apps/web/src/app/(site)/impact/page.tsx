import type { Metadata } from "next";
import { DownloadList, reportRow } from "@/components/site/downloads";
import { StatTable } from "@/components/site/impact";
import { ArrowButton, IvHead, IvPage, IvPhotos } from "@/components/site/impact-v6/parts";
import { pageMetadata } from "@/components/site/site-data";
import { loadTestimonials, TestimonialWall } from "@/components/site/testimonials/testimonials";
import { shortNameOf } from "@/components/site/view";
import { listContent, stopIfUnavailable } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "Impact",
  description: "Our figures with their sources and verification status, testimonials shared with consent, and project reports to download.",
  path: "/impact",
});

export default async function ImpactPage() {
  const [stats, reports, programmes, testimonials] = await Promise.all([
    listContent("impact_stat"),
    listContent("report"),
    listContent("programme"),
    loadTestimonials(),
  ]);
  stopIfUnavailable(stats.unavailable, reports.unavailable, programmes.unavailable, testimonials.unavailable);
  const programmeNames = new Map(programmes.items.map((p) => [p.id, shortNameOf(p.data)]));
  const overall = stats.items.filter((s) => !s.data.programmeId);
  const perProgramme = stats.items.filter((s) => s.data.programmeId);
  const verified = stats.items.filter((s) => s.data.verified).length;

  return (
    <IvPage>
      <IvHead
        kicker="Our impact"
        title="What we have done, and how we know"
        lead="The young people our programmes reached, in figures and in their own words. Every figure shows where it comes from and whether we have checked it."
      >
        <IvPhotos
          photos={[
            ["impact-girls", "Two schoolgirls in uniform talking on their campus"],
            ["stemeep-circuit", "Hands wiring a circuit board during a STEM session"],
            ["raupam-students", "Students in school uniform at a programme session"],
          ]}
        />
      </IvHead>

      <section id="figures" aria-labelledby="figures-title" className="section">
        <div className="wrap">
          <p className="kicker">Figures</p>
          <div className="split">
            <h2 id="figures-title" className="iv-h2">
              Our figures and how we check them
            </h2>
            <div>
              <p className="iv-sub">
                {stats.items.length
                  ? `${verified} of ${stats.items.length} figures are verified. The rest come from our earlier website and are being checked against school records.`
                  : "Figures will appear here once they are published."}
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
          {overall.length ? <StatTable stats={overall} caption="Overall figures" /> : null}
          {perProgramme.length ? (
            <>
              <h3 className="iv-h3">By programme</h3>
              <p className="iv-sub">
                These programme figures are larger than the overall ones above, and the two sets don&apos;t yet agree. We show both, unverified, until they
                are checked.
              </p>
              <StatTable stats={perProgramme} caption="Figures by programme" programmes={programmeNames} />
            </>
          ) : null}
        </div>
      </section>

      <TestimonialWall cards={testimonials.cards} allSample={testimonials.allSample} />

      <section id="reports" aria-labelledby="reports-title" className="section">
        <div className="wrap">
          <p className="kicker">Reports</p>
          <h2 id="reports-title" className="iv-h2" style={{ marginBottom: 28 }}>
            Project and impact reports
          </h2>
          <DownloadList rows={reports.items.map(reportRow)} empty="Project and impact reports will be published here." />
        </div>
      </section>

      <section aria-labelledby="partner-title" className="section iv-band">
        <div className="wrap">
          <p className="kicker">Support the work</p>
          <div className="split">
            <h2 id="partner-title" className="iv-h2">
              Help us reach more schools
            </h2>
            <div>
              <p className="iv-sub">
                Sponsors and partners fund tour stops, equipment and mentoring. Tell us how you would like to work with us, and we will reply by email.
              </p>
              <div className="iv-actions">
                <ArrowButton href="/get-involved#partners" gold>
                  Partner with us
                </ArrowButton>
                <ArrowButton href="/partners">Our sponsor and partners</ArrowButton>
              </div>
            </div>
          </div>
        </div>
      </section>
    </IvPage>
  );
}
