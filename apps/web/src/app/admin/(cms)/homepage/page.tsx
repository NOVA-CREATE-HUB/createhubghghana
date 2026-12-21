import type { Metadata } from "next";
import { HomepageScreen } from "@/components/admin/screens/singletons";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Homepage" };

export default function HomepagePage() {
  return <HomepageScreen />;
}
