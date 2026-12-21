import { ContentListScreen } from "@/components/admin/screens/content-list";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export default function ContentListPage() {
  return <ContentListScreen />;
}
