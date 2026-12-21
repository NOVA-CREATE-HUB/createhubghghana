import type { Metadata } from "next";
import { ActivityScreen } from "@/components/admin/screens/account";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Activity log" };

export default function Page() {
  return <ActivityScreen />;
}
