import type { Metadata } from "next";
import { NavigationScreen } from "@/components/admin/screens/singletons";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Menus and links" };

export default function NavigationPage() {
  return <NavigationScreen />;
}
