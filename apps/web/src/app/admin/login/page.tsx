import type { Metadata } from "next";
import { LoginScreen } from "@/components/admin/screens/login";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return <LoginScreen />;
}
