import type { Metadata } from "next";
import { SettingsScreen } from "@/components/admin/screens/singletons";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Site settings" };

export default function SettingsPage() {
  return <SettingsScreen />;
}
