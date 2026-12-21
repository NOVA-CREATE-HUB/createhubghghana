import { expect, test } from "@playwright/test";
import { apiAs, DESKTOP, onlyOn, signInContext, visitorContext } from "./admin-support";

/**
 * Site settings feed the public footer. Change the phone number, publish,
 * see it in the footer, then put the original back.
 */

type Settings = { draft: Record<string, unknown> & { contact: Record<string, unknown> }; updatedAt: string };

async function restore(original: Settings["draft"]) {
  const api = await apiAs("admin");
  try {
    const current = (await (await api.get("/api/v1/admin/singletons/settings")).json()) as Settings;
    await api.patch("/api/v1/admin/singletons/settings", { data: { expectedUpdatedAt: current.updatedAt, draft: original } });
    await api.post("/api/v1/admin/singletons/settings/publish");
  } finally {
    await api.dispose();
  }
}

test.describe("site settings", () => {
  test.describe.configure({ mode: "serial" });

  test("a new phone number shows in the public footer after publishing", async ({ page, context, browser }, testInfo) => {
    onlyOn(testInfo, DESKTOP);
    const api = await apiAs("admin");
    const original = ((await (await api.get("/api/v1/admin/singletons/settings")).json()) as Settings).draft;
    await api.dispose();
    const phone = `+233 20 ${String(Date.now()).slice(-3)} ${String(Math.floor(Math.random() * 9000) + 1000)}`;

    try {
      await signInContext(context, "admin");
      await page.goto("/admin/settings");
      await page.getByLabel("Phone number").fill(phone);
      await expect(page.getByText(/^Saved \d/)).toBeVisible({ timeout: 10_000 });
      await page.getByRole("button", { name: /^Publish/ }).click();
      await expect(page.getByRole("status").filter({ hasText: /^Published/ })).toBeVisible();

      // Usually live within a second or two. Allow the 60 s safety refresh:
      // in `next dev`, public tabs open in other tests auto-refresh the moment
      // the cache is dropped and can re-cache the old footer (reported).
      test.setTimeout(120_000);
      const published = Date.now();
      const visitor = await visitorContext(browser, testInfo);
      await expect(async () => {
        const site = await visitor.newPage();
        try {
          await site.goto("/");
          await expect(site.getByRole("contentinfo").getByText(phone)).toBeVisible({ timeout: 1000 });
        } finally {
          await site.close();
        }
      }).toPass({ timeout: 75_000, intervals: [250, 500, 500, 1000, 2000] });
      testInfo.annotations.push({ type: "live after", description: `${Date.now() - published} ms` });
      await visitor.close();
    } finally {
      await restore(original);
    }
  });
});
