import type { APIRequestContext } from "@playwright/test";

/**
 * Breadth-first crawl of every same-origin page reachable from the seeds,
 * following <a href> only. Returns each page with the status it answered and
 * the page that linked to it, so a broken link names where it lives.
 *
 * Admin pages are skipped: they need a session and have their own specs.
 */
export type CrawledPage = { path: string; status: number; from: string; contentType: string };

const SKIP = [/^\/admin/, /^\/api\//, /^\/media\//, /^\/_next\//];

export async function crawlSite(
  request: APIRequestContext,
  seeds: string[] = ["/"],
  limit = 400,
): Promise<{ pages: CrawledPage[]; external: Map<string, string> }> {
  const queue: { path: string; from: string }[] = seeds.map((path) => ({ path, from: "(seed)" }));
  const seen = new Set<string>(seeds);
  const pages: CrawledPage[] = [];
  const external = new Map<string, string>();

  while (queue.length && pages.length < limit) {
    const { path, from } = queue.shift()!;
    const res = await request.get(path, { maxRedirects: 5, failOnStatusCode: false });
    const contentType = res.headers()["content-type"] ?? "";
    pages.push({ path, status: res.status(), from, contentType });
    if (!contentType.includes("text/html") || res.status() >= 400) continue;

    const html = await res.text();
    for (const [, raw] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"/gi)) {
      const href = raw.replace(/&amp;/g, "&");
      if (/^(mailto:|tel:|javascript:|#)/i.test(href)) continue;
      if (/^https?:\/\//i.test(href)) {
        external.set(href, path);
        continue;
      }
      const url = new URL(href, "http://x" + path);
      const next = url.pathname;
      if (SKIP.some((re) => re.test(next)) || seen.has(next)) continue;
      seen.add(next);
      queue.push({ path: next, from: path });
    }
  }
  return { pages, external };
}
