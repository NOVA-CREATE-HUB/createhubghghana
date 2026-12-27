import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { crawlSite, type CrawledPage } from "./crawl";

/**
 * Site-wide quality gate. One crawl discovers every public page; each page is
 * then checked for: no broken links, page basics (title, description, one h1,
 * lang, alt text), zero console errors, no failed requests, WCAG 2.2 AA via
 * axe, and no horizontal overflow at every width from 320 to 2560.
 */
const WIDTHS = [320, 375, 768, 1024, 1440, 2560];

let pages: CrawledPage[] = [];

test.beforeAll(async ({ request }) => {
  const result = await crawlSite(request);
  pages = result.pages;
  console.log(`crawled ${pages.length} pages; ${result.external.size} external links`);
});

test("no internal link is broken", async () => {
  const broken = pages.filter((p) => p.status >= 400).map((p) => `${p.status} ${p.path}  (linked from ${p.from})`);
  expect(broken, broken.join("\n")).toEqual([]);
  expect(pages.length).toBeGreaterThan(0);
});

async function visit(page: Page, path: string) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => {
    // Prefetches cancelled by navigation are not failures.
    if (r.failure()?.errorText.includes("ERR_ABORTED")) return;
    errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && new URL(r.url()).origin === new URL(page.url() || r.url()).origin)
      errors.push(`http ${r.status()}: ${r.url()}`);
  });
  await page.goto(path, { waitUntil: "networkidle" });
  return errors;
}

test("every page: basics, no errors, axe clean, no overflow", async ({ page }) => {
  test.setTimeout(30 * 60_000);
  const failures: string[] = [];
  const htmlPages = pages.filter((p) => p.status < 400 && p.contentType.includes("text/html"));

  for (const { path } of htmlPages) {
    await page.setViewportSize({ width: 1440, height: 900 });
    const errors = await visit(page, path);
    failures.push(...errors.map((e) => `${path}: ${e}`));

    const basics = await page.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
      h1: document.querySelectorAll("h1").length,
      lang: document.documentElement.lang,
      imgsNoAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).map((i) => i.src),
      emptyLinks: [...document.querySelectorAll("a")]
        .filter((a) => !(a.textContent?.trim() || a.getAttribute("aria-label") || a.querySelector("img[alt]:not([alt=''])")))
        .map((a) => a.getAttribute("href")),
      hashLinks: [...document.querySelectorAll('a[href="#"]')].length,
    }));
    if (!basics.title) failures.push(`${path}: missing <title>`);
    if (!basics.description) failures.push(`${path}: missing meta description`);
    if (basics.h1 !== 1) failures.push(`${path}: has ${basics.h1} <h1> elements (want 1)`);
    if (!basics.lang) failures.push(`${path}: <html> has no lang`);
    if (basics.imgsNoAlt.length) failures.push(`${path}: images without alt: ${basics.imgsNoAlt.join(", ")}`);
    if (basics.emptyLinks.length) failures.push(`${path}: links with no accessible name: ${basics.emptyLinks.join(", ")}`);
    if (basics.hashLinks) failures.push(`${path}: ${basics.hashLinks} placeholder href="#" links`);

    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    for (const v of axe.violations)
      failures.push(`${path}: axe ${v.impact} ${v.id} — ${v.help} (${v.nodes.length} nodes: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")})`);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        if (doc.scrollWidth <= doc.clientWidth + 1) return null;
        const culprits = [...document.querySelectorAll("body *")]
          .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1)
          .slice(0, 3)
          .map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.split(" ").slice(0, 2).join(".") : ""));
        return `${doc.scrollWidth}px > ${doc.clientWidth}px (${culprits.join(", ")})`;
      });
      if (overflow) failures.push(`${path} @${width}px: horizontal overflow ${overflow}`);
    }
  }
  expect(failures, failures.join("\n")).toEqual([]);
});
