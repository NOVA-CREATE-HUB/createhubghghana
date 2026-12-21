import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { NewsList } from "@/components/site/lists";
import { NvIntro, NvJumps } from "@/components/site/news-v6/bits";
import { ResourceSections } from "@/components/site/resource-sections";
import { pageMetadata } from "@/components/site/site-data";
import { listContent } from "@/lib/public-api";

export const metadata: Metadata = pageMetadata({
  title: "News and resources",
  description: "News, event highlights and announcements from CREATE Hub Ghana, plus learning materials and downloads.",
  path: "/news",
});

export default async function NewsPage() {
  const [posts, resources, reports] = await Promise.all([listContent("post"), listContent("resource"), listContent("report")]);
  const allDemo = posts.items.length > 0 && posts.items.every((p) => p.isDemo);
  return (
    <div className="nv-scope">
      <NvIntro kicker="News and resources" title="What we have been doing" lead="News, event highlights and announcements, and materials you can learn from or download.">
        <NvJumps
          label="On this page"
          links={[
            { href: "#news", text: "News", count: posts.items.length },
            { href: "#learning", text: "Learning materials" },
            { href: "#downloads", text: "Downloads" },
          ]}
        />
      </NvIntro>
      <Container className="flex flex-col gap-[clamp(64px,8vw,112px)] py-[clamp(56px,7vw,96px)]">
        <section id="news" aria-labelledby="news-title" className="flex max-w-5xl scroll-mt-24 flex-col gap-6">
          <div className="nv-head !mb-0">
            <div>
              <p className="nv-kicker">Latest first</p>
              <h2 id="news-title" className="nv-h2">
                News
              </h2>
            </div>
            {allDemo ? <DemoBadge label="Sample posts" /> : null}
          </div>
          {posts.unavailable ? <CalmNotice what="news" /> : null}
          {posts.items.length ? (
            <div>
              <NewsList posts={posts.items} showDemoPerItem={!allDemo} />
            </div>
          ) : (
            <EmptyState>No news yet. New posts will appear here.</EmptyState>
          )}
        </section>
        <ResourceSections resources={resources.items} reports={reports.items} unavailable={resources.unavailable} />
      </Container>
    </div>
  );
}
