import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/public-api";
import { SITE_URL } from "@/components/site/site-data";

const STATIC_PATHS = [
  "/",
  "/about",
  "/programmes",
  "/events",
  "/impact",
  "/stories",
  "/news",
  "/resources",
  "/get-involved",
  "/partners",
  "/contact",
  "/sample-content",
];

/** Fixed routes plus every published, routable CMS item. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getSitemapEntries();
  const seen = new Set(STATIC_PATHS);
  return [
    ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.8 })),
    ...entries
      .filter((e) => !seen.has(e.path))
      .map((e) => ({ url: `${SITE_URL}${e.path}`, lastModified: new Date(e.updatedAt), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
