import type { Metadata } from "next";
import { UsersScreen } from "@/components/admin/screens/users";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Users and roles" };

export default function Page() {
  return <UsersScreen />;
}
