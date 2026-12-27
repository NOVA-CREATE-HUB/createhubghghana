import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { NvIntro, NvJumps } from "@/components/site/news-v6/bits";
import { ResourceSections } from "@/components/site/resource-sections";
import { pageMetadata } from "@/components/site/site-data";
import { listContent, stopIfUnavailable } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "Resources",
  description: "Courses, guides and downloads from CREATE Hub Ghana for students, schools, volunteers and partners.",
  path: "/resources",
});

export default async function ResourcesPage() {
  const [resources, reports] = await Promise.all([listContent("resource"), listContent("report")]);
  stopIfUnavailable(resources.unavailable, reports.unavailable);
  return (
    <div className="nv-scope">
      <NvIntro
        kicker="Resources"
        title="Courses, guides and files you can use"
        lead="For students, teachers and partners: learn from our materials, or download reports and guides."
      >
        <NvJumps
          label="On this page"
          links={[
            { href: "#learning", text: "Learning materials" },
            { href: "#downloads", text: "Downloads" },
          ]}
        />
      </NvIntro>
      <Container className="flex flex-col gap-[clamp(64px,8vw,112px)] py-[clamp(56px,7vw,96px)]">
        <ResourceSections resources={resources.items} reports={reports.items} unavailable={resources.unavailable} />
      </Container>
    </div>
  );
}
