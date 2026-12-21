import type { Metadata } from "next";
import { AccountScreen } from "@/components/admin/screens/account";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Your account" };

export default function Page() {
  return <AccountScreen />;
}
