import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CORE_AREA_LABELS } from "@create/contract";
import { Article } from "@/components/site/article";
import { DetailFallback, DetailUnavailable, Fact } from "@/components/site/detail-bits";
import { DownloadAction, resourceRow } from "@/components/site/downloads";
import { pageMetadata } from "@/components/site/site-data";
import { AUDIENCE_LABELS, shortNameOf } from "@/components/site/view";
import { getContent, listContent, stopIfUnavailable } from "@/lib/public-api";

export async function generateStaticParams() {
  const { items } = await listContent("resource");
  return items.length ? items.map((r) => ({ slug: r.slug })) : [{ slug: "sample" }];
}

export async function generateMetadata({ params }: PageProps<"/resources/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getContent("resource", slug);
  if (!item) return { title: "Resource not found" };
  return pageMetadata({
    title: item.data.title,
    description: item.data.summary,
    path: `/resources/${slug}`,
    seo: item.data.seo,
    media: item.media,
    image: item.data.coverMediaId ? item.media[item.data.coverMediaId] : null,
  });
}

export default function ResourcePage({ params }: PageProps<"/resources/[slug]">) {
  return (
    <Suspense fallback={<DetailFallback label="Loading resource…" />}>
      <ResourceDetail params={params} />
    </Suspense>
  );
}

async function ResourceDetail({ params }: Pick<PageProps<"/resources/[slug]">, "params">) {
  const { slug } = await params;
  const { item: r, unavailable } = await getContent("resource", slug);
  stopIfUnavailable(unavailable);
  if (!r) {
    if (unavailable) return <DetailUnavailable title="Resource" what="this resource" />;
    notFound();
  }
  const row = resourceRow(r);
  const programme = r.data.programmeId ? (await listContent("programme", { ids: [r.data.programmeId] })).items[0] : undefined;
  return (
    <Article
      back={{ href: "/resources", label: "All learning materials" }}
      title={r.data.title}
      lead={r.data.summary}
      isDemo={r.isDemo}
      seed={r.slug}
      image={r.data.coverMediaId ? r.media[r.data.coverMediaId] : null}
      body={r.data.description}
      meta={<p>{row.meta}</p>}
      aside={
        <>
          <Fact label="Get it">
            <DownloadAction file={row.file} external={row.external} title={r.data.title} />
          </Fact>
          {r.data.audiences.length ? <Fact label="For">{r.data.audiences.map((a) => AUDIENCE_LABELS[a]).join(", ")}</Fact> : null}
          {r.data.coreAreas.length ? <Fact label="Core areas">{r.data.coreAreas.map((a) => CORE_AREA_LABELS[a]).join("; ")}</Fact> : null}
          {programme ? (
            <Fact label="Programme">
              <Link className="link font-semibold" href={`/programmes/${programme.slug}`}>
                {shortNameOf(programme.data)}
              </Link>
            </Fact>
          ) : null}
        </>
      }
    />
  );
}
