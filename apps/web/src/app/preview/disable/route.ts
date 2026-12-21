import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("path");
  const path = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  (await draftMode()).disable();
  redirect(path);
}
