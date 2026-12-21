import { CmsShell } from "@/components/admin/shell";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export default function CmsLayout({ children }: LayoutProps<"/admin">) {
  return <CmsShell>{children}</CmsShell>;
}
