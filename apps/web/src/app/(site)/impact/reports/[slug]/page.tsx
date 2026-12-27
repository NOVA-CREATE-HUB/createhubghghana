import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailFallback, DetailUnavailable } from "@/components/site/detail-bits";
import { DownloadAction, reportRow } from "@/components/site/downloads";
import { IvArticle, IvFact } from "@/components/site/impact-v6/parts";
import { pageMetadata } from "@/components/site/site-data";
import { shortNameOf } from "@/components/site/view";
import { getContent, listContent, stopIfUnavailable } from "@/lib/public-api";

export async function generateStaticParams() {
  const { items } = await listContent("report");
  return items.length ? items.map((r) => ({ slug: r.slug })) : [{ slug: "sample" }];
}

export async function generateMetadata({ params }: PageProps<"/impact/reports/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getContent("report", slug);
  if (!item) return { title: "Report not found" };
  return pageMetadata({
    title: item.data.title,
    description: item.data.summary,
    path: `/impact/reports/${slug}`,
    seo: item.data.seo,
    media: item.media,
    image: item.data.coverMediaId ? item.media[item.data.coverMediaId] : null,
  });
}

export default function ReportPage({ params }: PageProps<"/impact/reports/[slug]">) {
  return (
    <Suspense fallback={<DetailFallback label="Loading report…" />}>
      <ReportDetail params={params} />
    </Suspense>
  );
}

async function ReportDetail({ params }: Pick<PageProps<"/impact/reports/[slug]">, "params">) {
  const { slug } = await params;
  const { item: r, unavailable } = await getContent("report", slug);
  stopIfUnavailable(unavailable);
  if (!r) {
    if (unavailable) return <DetailUnavailable title="Report" what="this report" />;
    notFound();
  }
  const row = reportRow(r);
  const programme = r.data.programmeId ? (await listContent("programme", { ids: [r.data.programmeId] })).items[0] : undefined;
  return (
    <IvArticle
      back={{ href: "/resources", label: "All resources and reports" }}
      kicker="Report"
      title={r.data.title}
      lead={r.data.summary}
      isDemo={r.isDemo}
      image={r.data.coverMediaId ? r.media[r.data.coverMediaId] : null}
      fallbackPhotos={[
        ["impact-girls", "Two schoolgirls in uniform talking on their campus"],
        ["chsset-auditorium", "Senior high students watching a CHSSET session in an auditorium"],
        ["raupam-students", "Students in school uniform at a programme session"],
      ]}
      meta={<p>{row.meta}</p>}
      aside={
        <>
          <IvFact label="Download">
            <DownloadAction file={row.file} external="" title={r.data.title} />
          </IvFact>
          {programme ? (
            <IvFact label="Programme">
              <Link href={`/programmes/${programme.slug}`}>{shortNameOf(programme.data)}</Link>
            </IvFact>
          ) : null}
        </>
      }
    />
  );
}
