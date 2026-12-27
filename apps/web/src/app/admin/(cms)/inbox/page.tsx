import type { Metadata } from "next";
import { InboxScreen } from "@/components/admin/screens/inbox";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Forms inbox" };

export default function Page() {
  return <InboxScreen />;
}
