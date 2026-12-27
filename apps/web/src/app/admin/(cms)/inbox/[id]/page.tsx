import type { Metadata } from "next";
import { SubmissionDetailScreen } from "@/components/admin/screens/submission-detail";

/** The CMS renders only in the browser, behind a sign-in; skip instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Submission" };

export default function Page() {
  return <SubmissionDetailScreen />;
}
