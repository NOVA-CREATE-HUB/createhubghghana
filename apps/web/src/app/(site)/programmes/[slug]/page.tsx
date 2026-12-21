import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CalmNotice } from "@/components/site/calm-notice";
import { DetailFallback } from "@/components/site/detail-bits";
import { DetailAbout, DetailApply, DetailEvents, DetailHead, DetailImpact, DetailPlan, DetailStories, DetailTour } from "@/components/site/programmes-v6/detail";
import { PageV6 } from "@/components/site/programmes-v6/ui";
import { pageMetadata } from "@/components/site/site-data";
import { isPlanned, shortNameOf, toTourStops } from "@/components/site/view";
import { getContent, listContent } from "@/lib/public-api";

export async function generateStaticParams() {
  const { items } = await listContent("programme");
  return items.length ? items.map((p) => ({ slug: p.slug })) : [{ slug: "chsset" }];
}

export async function generateMetadata({ params }: PageProps<"/programmes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getContent("programme", slug);
  if (!item) return { title: "Programme not found" };
  return pageMetadata({
    title: item.data.shortName ? `${item.data.shortName}: ${item.data.title}` : item.data.title,
    description: item.data.summary,
    path: `/programmes/${slug}`,
    seo: item.data.seo,
    media: item.media,
    image: item.data.heroMediaId ? item.media[item.data.heroMediaId] : null,
  });
}

export default function ProgrammePage({ params }: PageProps<"/programmes/[slug]">) {
  return (
    <Suspense fallback={<DetailFallback label="Loading programme…" />}>
      <ProgrammeDetail params={params} />
    </Suspense>
  );
}

async function ProgrammeDetail({ params }: Pick<PageProps<"/programmes/[slug]">, "params">) {
  const { slug } = await params;
  const { item: p, unavailable } = await getContent("programme", slug);
  if (!p) {
    if (unavailable)
      return (
        <PageV6>
          <div className="wrap pv-head pv-section">
            <h1>Programme</h1>
            <CalmNotice what="this programme" />
          </div>
        </PageV6>
      );
    notFound();
  }

  const [stats, events, stories, stops] = await Promise.all([
    listContent("impact_stat", { ids: p.data.impactStatIds }),
    listContent("event", { programmeId: p.id, upcoming: true }),
    listContent("story", { programmeId: p.id }),
    listContent("tour_stop"),
  ]);
  const tourStops = toTourStops(stops.items.filter((s) => s.data.programmeId === p.id));
  const planned = isPlanned(p);
  const name = shortNameOf(p.data);
  const cta = p.data.applicationForm.enabled && !planned;

  return (
    <PageV6>
      <article>
        <DetailHead p={p} cta={cta} />
        <DetailAbout p={p} cta={cta} />
        <DetailPlan p={p} />
        <DetailImpact p={p} stats={stats.items} />
        <DetailTour stops={tourStops} />
        <DetailEvents name={name} events={events.items} />
        <DetailStories name={name} stories={stories.items} />
        <DetailApply p={p} schoolOptions={[]} />
      </article>
    </PageV6>
  );
}
