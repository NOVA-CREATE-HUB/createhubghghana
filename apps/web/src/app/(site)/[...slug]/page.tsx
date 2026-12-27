import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DetailFallback, DetailUnavailable } from "@/components/site/detail-bits";
import { V6Page, V6PageHead } from "@/components/site/about-v6/page-head";
import { PageSections } from "@/components/site/sections/page-sections";
import { pageMetadata } from "@/components/site/site-data";
import { getContent, listContent, stopIfUnavailable } from "@/lib/public-api";

/**
 * Any page an editor creates in the CMS is served at /<slug>, built from its
 * sections. Pages with their own route (About, Contact…) never reach here.
 */
const OWN_ROUTES = new Set(["about", "get-involved", "partners", "contact"]);

function slugOf(parts: string[]): string | null {
  return parts.length === 1 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(parts[0]) ? parts[0] : null;
}

export async function generateStaticParams() {
  const { items } = await listContent("page");
  const params = items.filter((p) => !OWN_ROUTES.has(p.slug)).map((p) => ({ slug: [p.slug] }));
  return params.length ? params : [{ slug: ["sample-page"] }];
}

export async function generateMetadata({ params }: PageProps<"/[...slug]">): Promise<Metadata> {
  const slug = slugOf((await params).slug);
  const { item } = slug ? await getContent("page", slug) : { item: null };
  if (!item) return { title: "Page not found" };
  return pageMetadata({
    title: item.data.title,
    description: item.data.summary,
    path: `/${slug}`,
    seo: item.data.seo,
    media: item.media,
    image: item.data.heroMediaId ? item.media[item.data.heroMediaId] : null,
  });
}

export default function CmsPage({ params }: PageProps<"/[...slug]">) {
  return (
    <Suspense fallback={<DetailFallback label="Loading page…" />}>
      <CmsPageContent params={params} />
    </Suspense>
  );
}

async function CmsPageContent({ params }: Pick<PageProps<"/[...slug]">, "params">) {
  const slug = slugOf((await params).slug);
  if (!slug) notFound();
  const { item, unavailable } = await getContent("page", slug);
  stopIfUnavailable(unavailable);
  if (!item) {
    if (unavailable) return <DetailUnavailable title="Page" what="this page" />;
    notFound();
  }
  return (
    <V6Page>
      <V6PageHead title={item.data.title} lead={item.data.summary} isDemo={item.isDemo} />
      <PageSections sections={item.data.sections} media={item.media} />
    </V6Page>
  );
}
