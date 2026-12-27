import type { Metadata } from "next";
import { DemoBadge } from "@/components/ui/demo-badge";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { getPage } from "@/components/site/cms-page";
import { PartnershipForm } from "@/components/site/forms/public-forms";
import { IvHead, IvPage, IvPhotos } from "@/components/site/impact-v6/parts";
import { PartnerGrid } from "@/components/site/impact-v6/partner-grid";
import { PageSections } from "@/components/site/sections/page-sections";
import { getSettings, pageMetadata } from "@/components/site/site-data";
import { listContent, stopIfUnavailable } from "@/lib/public-api";

const PATH = "/partners";

export async function generateMetadata(): Promise<Metadata> {
  const { item } = await getPage("partners");
  return pageMetadata({
    title: item?.data.title || "Our sponsor and partners",
    description: item?.data.summary || "The organisations that support CREATE Hub Ghana, and how your organisation can partner with us.",
    path: PATH,
    seo: item?.data.seo,
    media: item?.media,
  });
}

const WAYS = [
  { title: "Sponsor a programme or event", body: "Fund a CHSSET tour stop, a STEMeep workshop or a summit, and see the report on what it made possible." },
  { title: "Run something with us", body: "Bring trainers, mentors or a venue, and deliver a session alongside our team." },
  { title: "Give equipment or services", body: "Laptops, kits, software, transport or printing all go straight into the programmes, and into CREATE Labs when it opens." },
];

type Settings = Awaited<ReturnType<typeof getSettings>>;

function SponsorPanel({ sponsors, sponsor }: { sponsors: { id: string; data: { title: string } }[]; sponsor: Settings["sponsor"] }) {
  return (
    <section aria-labelledby="sponsor-title" className="section-tight">
      <div className="wrap">
        <div className="iv-panel iv-sponsor">
          <div>
            <p className="kicker">Backed by</p>
            <h2 id="sponsor-title" className="iv-h2">
              Our sponsor
            </h2>
          </div>
          <div className="iv-stack">
            {sponsors.length ? (
              sponsors.map((s) => (
                <p key={s.id} className="iv-sponsor-name">
                  {s.data.title}
                </p>
              ))
            ) : (
              <>
                {sponsor.isDemo ? <DemoBadge /> : null}
                <p className="iv-sponsor-name">{sponsor.name && !sponsor.isDemo ? sponsor.name : "Sponsoring institution to be confirmed"}</p>
                <p className="iv-sub">
                  CREATE Hub Ghana is backed by a sponsoring institution. Its name and approved logo will appear here once they are confirmed.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function PartnersPage() {
  const [{ item, unavailable }, partners, settings] = await Promise.all([getPage("partners"), listContent("partner"), getSettings()]);
  stopIfUnavailable(unavailable, partners.unavailable);
  const sponsors = partners.items.filter((p) => p.data.tier === "sponsor");
  const listed = partners.items.filter((p) => p.data.tier === "partner");
  const intro = (item?.data.sections ?? []).find((s) => s.kind === "rich_text" && !s.heading);
  const extra = (item?.data.sections ?? []).filter((s) => s.kind !== "partner_wall" && s.kind !== "form" && s !== intro);

  return (
    <IvPage>
      <IvHead
        kicker="Partners"
        title={item?.data.title || "Our sponsor and partners"}
        lead={item?.data.summary || "The organisations that support our programmes."}
      >
        {unavailable ? <CalmNotice what="the latest version of this page" className="iv-notice" /> : null}
        <IvPhotos
          photos={[
            ["chsset-auditorium", "Senior high students watching a CHSSET session in an auditorium"],
            ["labs-drone", "A young woman assembling a drone at a workbench"],
            ["strip-students", "Two students concentrating on a shared screen"],
          ]}
        />
      </IvHead>

      <SponsorPanel sponsors={sponsors} sponsor={settings.sponsor} />

      <section aria-labelledby="wall-title" className="section-tight">
        <div className="wrap">
          <p className="kicker">Trusted by</p>
          <h2 id="wall-title" className="iv-h2" style={{ marginBottom: 16 }}>
            Partners
          </h2>
          {intro && intro.kind === "rich_text" ? (
            <p className="iv-sub" style={{ marginBottom: 28 }}>
              {intro.body.map((b) => ("content" in b ? b.content.map((n) => n.text).join("") : "")).join(" ")}
            </p>
          ) : null}
          {partners.unavailable ? <CalmNotice what="our partners" /> : null}
          {listed.length ? <PartnerGrid partners={listed} /> : <EmptyState>Partners will be listed here once they are confirmed.</EmptyState>}
        </div>
      </section>

      <section id="enquiry" aria-labelledby="enquiry-title" className="section iv-band" style={{ scrollMarginTop: 24 }}>
        <div className="wrap">
          <p className="kicker">Work with us</p>
          <div className="split">
            <div>
              <h2 id="enquiry-title" className="iv-h2">
                Partner with us
              </h2>
              <ul className="iv-ways">
                {WAYS.map((w) => (
                  <li key={w.title}>
                    <h3>{w.title}</h3>
                    <p>{w.body}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="iv-form">
              <PartnershipForm id="enquiry" />
            </div>
          </div>
        </div>
      </section>

      {extra.length ? <PageSections sections={extra} media={item?.media ?? {}} /> : null}
    </IvPage>
  );
}
