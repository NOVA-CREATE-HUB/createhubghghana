import type { Metadata } from "next";
import { ViewTransition } from "react";
import { SkipLink } from "@/components/ui/skip-link";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { PreviewBanner } from "@/components/site/preview-banner";
import { getSettings, SITE_URL } from "@/components/site/site-data";

/** Site-wide SEO defaults from the CMS settings; pages override title and description. */
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const og = s.seo.ogImage;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: s.seo.defaultTitle, template: s.seo.titleTemplate },
    description: s.seo.description,
    openGraph: {
      siteName: s.orgName,
      locale: "en_GH",
      type: "website",
      ...(og ? { images: [{ url: og.url, alt: og.alt, width: og.width ?? undefined, height: og.height ?? undefined }] } : {}),
    },
    twitter: { card: "summary_large_image" },
  };
}

/** Public site chrome. The CMS under /admin has its own layout. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SkipLink />
      <PreviewBanner />
      <Header />
      <ViewTransition default="page">
        <main id="main" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
      </ViewTransition>
      <Footer />
    </>
  );
}
