import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Article } from "@/components/site/article";
import { DetailFallback, DetailUnavailable, Fact } from "@/components/site/detail-bits";
import { formatDate } from "@/components/site/format";
import { categoryLabel } from "@/components/site/lists";
import { pageMetadata } from "@/components/site/site-data";
import { getContent, listContent, stopIfUnavailable } from "@/lib/public-api";

export async function generateStaticParams() {
  const { items } = await listContent("post");
  return items.length ? items.map((p) => ({ slug: p.slug })) : [{ slug: "sample" }];
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getContent("post", slug);
  if (!item) return { title: "Post not found" };
  const meta = pageMetadata({
    title: item.data.title,
    description: item.data.summary,
    path: `/news/${slug}`,
    seo: item.data.seo,
    media: item.media,
    image: item.data.heroMediaId ? item.media[item.data.heroMediaId] : null,
  });
  return { ...meta, openGraph: { ...meta.openGraph, type: "article", publishedTime: item.publishedAt ?? undefined } };
}

export default function PostPage({ params }: PageProps<"/news/[slug]">) {
  return (
    <Suspense fallback={<DetailFallback label="Loading post…" />}>
      <PostDetail params={params} />
    </Suspense>
  );
}

async function PostDetail({ params }: Pick<PageProps<"/news/[slug]">, "params">) {
  const { slug } = await params;
  const { item: p, unavailable } = await getContent("post", slug);
  stopIfUnavailable(unavailable);
  if (!p) {
    if (unavailable) return <DetailUnavailable title="News" what="this post" />;
    notFound();
  }
  const date = p.publishedAt ?? p.updatedAt;
  const more = (await listContent("post", { limit: 4 })).items.filter((x) => x.id !== p.id).slice(0, 3);
  return (
    <Article
      back={{ href: "/news", label: "All news and resources" }}
      title={p.data.title}
      lead={p.data.summary}
      isDemo={p.isDemo}
      seed={p.slug}
      image={p.data.heroMediaId ? p.media[p.data.heroMediaId] : null}
      body={p.data.body}
      meta={
        <p>
          {categoryLabel(p.data.category)}, <time dateTime={date}>{formatDate(date)}</time>
          {p.data.author ? `. By ${p.data.author}` : ""}
        </p>
      }
      aside={
        <>
          {p.data.tags.length ? <Fact label="Topics">{p.data.tags.join(", ")}</Fact> : null}
          {more.length ? (
            <Fact label="More news">
              <ul className="flex flex-col gap-(--space-xs)">
                {more.map((m) => (
                  <li key={m.id}>
                    <Link className="link font-semibold" href={`/news/${m.slug}`}>
                      {m.data.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </Fact>
          ) : null}
        </>
      }
    />
  );
}
