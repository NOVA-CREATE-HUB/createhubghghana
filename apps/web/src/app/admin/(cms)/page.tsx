import type { Metadata } from "next";
import { DashboardScreen } from "@/components/admin/screens/dashboard";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Dashboard" };

export default function Page() {
  return <DashboardScreen />;
}
