import type { Metadata } from "next";
import { MediaLibraryScreen } from "@/components/admin/screens/media-library";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Media library" };

export default function Page() {
  return <MediaLibraryScreen />;
}
