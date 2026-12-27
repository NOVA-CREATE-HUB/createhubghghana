import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminRoot } from "@/components/admin/admin-root";
import "./admin.css";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "CMS", template: "%s · CREATE Hub Ghana CMS" },
  robots: { index: false, follow: false },
};

function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper text-[0.875rem] text-muted" role="status">
      Loading the CMS…
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<Loading />}>
      <AdminRoot>{children}</AdminRoot>
    </Suspense>
  );
}
