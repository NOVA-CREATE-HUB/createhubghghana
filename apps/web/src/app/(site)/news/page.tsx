import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { DemoBadge } from "@/components/ui/demo-badge";
import { CalmNotice, EmptyState } from "@/components/site/calm-notice";
import { formatDate } from "@/components/site/format";
import { categoryLabel } from "@/components/site/lists";
import { FALLBACK_PHOTOS, fallbackPhoto } from "@/components/site/news-v6/bits";
import { NewsFront, type NewsCard, type ResourceLink } from "@/components/site/news-v6/news-front";
import { ResourceSections } from "@/components/site/resource-sections";
import { pageMetadata } from "@/components/site/site-data";
import { listContent, type Item, stopIfUnavailable } from "@/lib/public-api";
import "@/components/site/news-v6/news-front.css";

export const metadata: Metadata = pageMetadata({
  title: "News and resources",
  description: "News, event highlights and announcements from CREATE Hub Ghana, plus learning materials and downloads.",
  path: "/news",
});

const RESOURCE_KINDS: Record<string, string> = { download: "Download", course: "Course", guide: "Guide", video: "Video", link: "Link" };

function toCard(p: Item<"post">, markEach: boolean, used: Set<string>): NewsCard {
  const media = p.data.heroMediaId ? p.media[p.data.heroMediaId] : undefined;
  const img = media && media.kind === "image" ? { src: media.url, alt: media.alt } : { src: uniquePhoto(p.slug, used), alt: "" };
  const iso = p.publishedAt ?? p.updatedAt;
  return {
    slug: p.slug,
    title: p.data.title,
    summary: p.data.summary,
    category: p.data.category,
    categoryLabel: categoryLabel(p.data.category),
    author: p.data.author || "CREATE Hub Ghana",
    date: formatDate(iso, { month: "short" }),
    iso,
    img,
    sample: markEach && p.isDemo,
  };
}

/** The item's stable photo, or the next unused one, so no two stories on the page share a picture. */
function uniquePhoto(slug: string, used: Set<string>): string {
  const first = fallbackPhoto(slug);
  const start = Math.max(0, FALLBACK_PHOTOS.indexOf(first));
  for (let i = 0; i < FALLBACK_PHOTOS.length; i++) {
    const candidate = FALLBACK_PHOTOS[(start + i) % FALLBACK_PHOTOS.length];
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate.replace("-sm.webp", ".webp");
    }
  }
  return first.replace("-sm.webp", ".webp");
}

export default async function NewsPage() {
  const [posts, resources, reports] = await Promise.all([listContent("post"), listContent("resource"), listContent("report")]);
  stopIfUnavailable(posts.unavailable, resources.unavailable, reports.unavailable);
  const allDemo = posts.items.length > 0 && posts.items.every((p) => p.isDemo);
  const used = new Set<string>();
  const cards = posts.items.map((p) => toCard(p, !allDemo, used));
  const explore: ResourceLink[] = resources.items
    .slice(0, 3)
    .map((r) => ({ href: `/resources/${r.slug}`, title: r.data.title, kind: RESOURCE_KINDS[r.data.resourceType] ?? "Resource" }));

  return (
    <div className="nv-scope nf">
      <Container className="pt-[clamp(40px,5vw,64px)]">
        <div className="nf-head">
          <div>
            <p className="nf-kicker">News and resources</p>
            <h1 className="nf-h1">What we have been doing</h1>
          </div>
          {allDemo ? <DemoBadge label="Sample posts" /> : null}
        </div>
        {posts.unavailable ? <CalmNotice what="news" /> : null}
        <section id="news" aria-label="News" className="scroll-mt-24">
          {cards.length ? <NewsFront posts={cards} resources={explore} /> : <EmptyState>No news yet. New posts will appear here.</EmptyState>}
        </section>
      </Container>
      <Container className="flex flex-col gap-[clamp(64px,8vw,112px)] py-[clamp(64px,8vw,112px)]">
        <ResourceSections resources={resources.items} reports={reports.items} unavailable={resources.unavailable} />
      </Container>
    </div>
  );
}
