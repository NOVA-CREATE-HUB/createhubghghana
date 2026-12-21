import { ViewTransition } from "react";
import { SkipLink } from "@/components/ui/skip-link";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";

/** Public site chrome. The CMS under /admin has its own layout. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SkipLink />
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
