import type { Metadata } from "next";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { IvHead, IvPage, IvPhotos } from "@/components/site/impact-v6/parts";
import { pageMetadata } from "@/components/site/site-data";
import { StorySpreads } from "@/components/site/stories";
import { listContent } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "Impact stories",
  description: "Stories from students, teachers and schools who took part in CREATE Hub Ghana programmes, shared with their consent.",
  path: "/stories",
});

export default async function StoriesPage() {
  const { items, unavailable } = await listContent("story");
  return (
    <IvPage>
      <IvHead
        kicker="Our impact"
        title="Impact stories"
        lead="Told by students, teachers and schools who agreed to share them. We never publish a story without recorded consent."
      >
        <IvPhotos
          photos={[
            ["commit-schoolgirl", "A schoolgirl carrying her bag and exercise book"],
            ["chsset-auditorium", "Senior high students watching a CHSSET session in an auditorium"],
            ["raupam-students", "Students in school uniform at a programme session"],
          ]}
        />
      </IvHead>
      <section aria-labelledby="stories-title" className="section">
        <div className="wrap">
          <h2 id="stories-title" className="kicker">
            {items.length === 1 ? "1 story" : `${items.length} stories`}
          </h2>
          {unavailable ? <CalmNotice what="stories" /> : null}
          {items.length ? <StorySpreads stories={items} /> : <EmptyState>Stories will appear here as they are written with the people in them.</EmptyState>}
        </div>
      </section>
    </IvPage>
  );
}
