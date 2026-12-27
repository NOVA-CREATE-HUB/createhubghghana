import { CalmNotice } from "./calm-notice";
import { DownloadList, reportRow, resourceRow } from "./downloads";
import "./news-v6/news-v6.css";
import type { Item } from "@/lib/public-api";

/** Learning materials (courses, guides, videos, links) and files to download, as two lists. */
export function ResourceSections({
  resources,
  reports,
  unavailable,
  headingLevel = 2,
}: {
  resources: Item<"resource">[];
  reports: Item<"report">[];
  unavailable: boolean;
  headingLevel?: 2 | 3;
}) {
  const H = `h${headingLevel}` as const;
  const learning = resources.filter((r) => r.data.resourceType !== "download");
  const downloads = [...resources.filter((r) => r.data.resourceType === "download").map(resourceRow), ...reports.map(reportRow)];
  return (
    <>
      <section id="learning" aria-labelledby="learning-title" className="flex scroll-mt-24 flex-col gap-6">
        <div>
          <p className="nv-kicker">Courses, guides, videos and links</p>
          <H id="learning-title" className="nv-h2">
            Learning materials
          </H>
        </div>
        {unavailable ? <CalmNotice what="learning materials" /> : null}
        <DownloadList rows={learning.map(resourceRow)} empty="Courses and guides will be listed here." />
      </section>
      <section id="downloads" aria-labelledby="downloads-title" className="flex scroll-mt-24 flex-col gap-6">
        <div>
          <p className="nv-kicker">Reports and files</p>
          <H id="downloads-title" className="nv-h2">
            Downloads
          </H>
        </div>
        <DownloadList rows={downloads} empty="Files to download, such as reports and guides, will appear here." />
      </section>
    </>
  );
}
