import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailFallback, DetailUnavailable } from "@/components/site/detail-bits";
import { formatDate } from "@/components/site/format";
import { IvArticle, IvFact } from "@/components/site/impact-v6/parts";
import { pageMetadata } from "@/components/site/site-data";
import { shortNameOf } from "@/components/site/view";
import { getContent, listContent } from "@/lib/public-api";

export async function generateStaticParams() {
  const { items } = await listContent("story");
  return items.length ? items.map((s) => ({ slug: s.slug })) : [{ slug: "sample" }];
}

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getContent("story", slug);
  if (!item) return { title: "Story not found" };
  return pageMetadata({
    title: item.data.title,
    description: item.data.summary,
    path: `/stories/${slug}`,
    seo: item.data.seo,
    media: item.media,
    image: item.data.heroMediaId ? item.media[item.data.heroMediaId] : null,
  });
}

export default function StoryPage({ params }: PageProps<"/stories/[slug]">) {
  return (
    <Suspense fallback={<DetailFallback label="Loading story…" />}>
      <StoryDetail params={params} />
    </Suspense>
  );
}

async function StoryDetail({ params }: Pick<PageProps<"/stories/[slug]">, "params">) {
  const { slug } = await params;
  const { item: s, unavailable } = await getContent("story", slug);
  if (!s) {
    if (unavailable) return <DetailUnavailable title="Story" what="this story" />;
    notFound();
  }
  const programme = s.data.programmeId ? (await listContent("programme", { ids: [s.data.programmeId] })).items[0] : undefined;
  return (
    <IvArticle
      back={{ href: "/stories", label: "All impact stories" }}
      kicker="Impact story"
      title={s.data.title}
      lead={s.data.summary}
      isDemo={s.isDemo}
      image={s.data.heroMediaId ? s.media[s.data.heroMediaId] : null}
      fallbackPhotos={[
        ["classroom-laptop", "Two pupils working together on a laptop in a classroom"],
        ["strip-students", "Two students concentrating on a shared screen"],
        ["stemeep-circuit", "Hands wiring a circuit board during a STEM session"],
      ]}
      body={s.data.body}
      meta={s.publishedAt ? <time dateTime={s.publishedAt}>{formatDate(s.publishedAt)}</time> : null}
      badges={s.data.consentObtained ? <span className="iv-consent">Shared with consent</span> : null}
      aside={
        <>
          {s.data.subjectDescription ? <IvFact label="Whose story">{s.data.subjectDescription}</IvFact> : null}
          {programme ? (
            <IvFact label="Programme">
              <Link href={`/programmes/${programme.slug}`}>{shortNameOf(programme.data)}</Link>
            </IvFact>
          ) : null}
          {s.data.consentNote ? <IvFact label="About consent">{s.data.consentNote}</IvFact> : null}
        </>
      }
    />
  );
}
