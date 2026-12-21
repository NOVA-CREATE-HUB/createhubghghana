/**
 * Full-page screenshots of the given paths at every target width.
 *
 *   pnpm qa:screens / /about /programmes/chsset
 *   BASE_URL=https://staging.example pnpm qa:screens /
 *
 * Writes to storage/qa-screens/<timestamp>/<path>@<width>.png (git-ignored)
 * and prints the folder. Reduced-motion is also captured at 375px, because
 * that is the state a motion-sensitive phone user sees.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const widths = (process.env.WIDTHS ?? "320,375,768,1024,1440,2560").split(",").map(Number);
const paths = process.argv.slice(2).length ? process.argv.slice(2) : ["/"];
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = join(process.cwd(), "storage", "qa-screens", stamp);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
for (const path of paths) {
  const name = path === "/" ? "home" : path.replace(/^\//, "").replace(/\//g, "_");
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: width < 768 ? 800 : 1000 } });
    await page.goto(base + path, { waitUntil: "networkidle" });
    // Let one-shot entrance motion settle so the capture shows the resting state.
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(outDir, `${name}@${width}.png`), fullPage: true });
    await page.close();
  }
  const rm = await browser.newPage({ viewport: { width: 375, height: 800 }, reducedMotion: "reduce" });
  await rm.goto(base + path, { waitUntil: "networkidle" });
  await rm.screenshot({ path: join(outDir, `${name}@375-reduced-motion.png`), fullPage: true });
  await rm.close();
}
await browser.close();
console.log(outDir);
