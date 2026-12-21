import { expect, test, type Page } from "@playwright/test";
import { deleteProgramme, DESKTOP, onlyOn, PHONE, signInContext, uniqueTitle, visitorContext } from "./admin-support";

/**
 * The demo path: create a programme, see the draft in the preview, publish,
 * and the public page shows it within seconds. Unpublishing takes it down.
 * The public checks use a fresh context because the preview turns on draft
 * mode for the editor's browser.
 */

async function openPreview(page: Page) {
  const toggle = page.getByRole("button", { name: "Preview", exact: true });
  if (await toggle.isVisible()) await toggle.click();
  return page.frameLocator('iframe[title="Preview of the public page with your draft changes"]');
}

test.describe("draft, preview and publish", () => {
  test("a new programme goes from draft to the public site", async ({ page, context, browser }, testInfo) => {
    onlyOn(testInfo, DESKTOP, PHONE);
    test.setTimeout(90_000);
    const title = uniqueTitle(testInfo, "Programme");
    const summary = `Summary written by the end-to-end test for ${title}.`;
    await signInContext(context, "editor");

    await page.goto("/admin/content/programme");
    await page.getByRole("button", { name: "New programme" }).click();
    const dialog = page.getByRole("dialog", { name: "New programme" });
    await dialog.getByLabel("Programme name").fill(title);
    await expect(dialog.getByText(/createhubghana\.org\/programmes\/e2e-programme-/)).toBeVisible();
    await dialog.getByRole("button", { name: "Create draft" }).click();

    await expect(page).toHaveURL(/\/admin\/content\/programme\/[0-9a-f-]{36}$/);
    const id = page.url().split("/").pop() as string;
    try {
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      const slug = await page.getByLabel("Web address").inputValue();
      expect(slug).toMatch(/^e2e-programme-/);

      // The checklist explains what's missing before publishing.
      await expect(page.getByText(/Summary/).first()).toBeVisible();
      await page.getByLabel("Summary").fill(summary);
      await expect(page.getByText(/^Saved \d/)).toBeVisible({ timeout: 10_000 });

      // The draft shows in the preview, not on the public site.
      const preview = await openPreview(page);
      await expect(preview.getByText(summary).first()).toBeVisible({ timeout: 20_000 });
      const visitor = await visitorContext(browser, testInfo);
      const publicPage = await visitor.newPage();
      await publicPage.goto(`/programmes/${slug}`);
      await expect(publicPage.getByText("Page not found")).toBeVisible();

      // Publish (close the phone preview first).
      const closePreview = page.getByRole("dialog", { name: "Preview" }).getByRole("button", { name: "Close" });
      if (await closePreview.isVisible()) await closePreview.click();
      await page.getByRole("button", { name: "Publish", exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: /^Published\./ })).toBeVisible();
      const published = Date.now();

      await expect(async () => {
        await publicPage.goto(`/programmes/${slug}`);
        await expect(publicPage.getByRole("heading", { level: 1 })).toContainText(title, { timeout: 1000 });
        await expect(publicPage.getByText(summary).first()).toBeVisible({ timeout: 1000 });
      }).toPass({ timeout: 5_000, intervals: [250, 500, 500, 1000] });
      testInfo.annotations.push({ type: "live after", description: `${Date.now() - published} ms` });

      // Unpublish takes it off the site. The visitor's tab is closed first:
      // in `next dev` an open tab auto-refreshes the instant the cache is
      // dropped and can re-cache the old page (reported to the lead).
      await publicPage.close();
      await page.getByRole("button", { name: "More actions" }).click();
      await page.getByRole("button", { name: "Unpublish", exact: true }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Unpublish" }).click();
      await expect(page.getByRole("status").filter({ hasText: /^Unpublished\./ })).toBeVisible();
      await expect(async () => {
        const fresh = await visitor.newPage();
        try {
          await fresh.goto(`/programmes/${slug}`);
          await expect(fresh.getByText("Page not found")).toBeVisible({ timeout: 1000 });
        } finally {
          await fresh.close();
        }
      }).toPass({ timeout: 5_000, intervals: [250, 500, 500, 1000] });
      await visitor.close();
    } finally {
      await deleteProgramme(id);
    }
  });
});
