import { ContentEditorScreen } from "@/components/admin/screens/content-editor";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export default function ContentEditorPage() {
  return <ContentEditorScreen />;
}
