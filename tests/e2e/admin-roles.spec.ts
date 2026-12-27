import { expect, test } from "@playwright/test";
import { apiAs, createProgramme, deleteProgramme, DESKTOP, onlyOn, PHONE, signInContext, uniqueTitle } from "./admin-support";

/**
 * Role limits are visible in the CMS (a disabled button with the reason next
 * to it) and enforced by the API.
 */

test.describe("role limits", () => {
  test("a contributor can save a draft but can't publish", async ({ page, context }, testInfo) => {
    onlyOn(testInfo, DESKTOP, PHONE);
    const item = await createProgramme("contributor", uniqueTitle(testInfo, "Contributor programme"), "A short summary.");
    try {
      await signInContext(context, "contributor");
      await page.goto(`/admin/content/programme/${item.id}`);
      const publish = page.getByRole("button", { name: "Publish", exact: true });
      await expect(publish).toHaveAttribute("aria-disabled", "true");
      await expect(publish).toHaveAccessibleDescription(/can save drafts but not publish/);
      await publish.click({ force: true });
      await expect(page.getByText("Published. ")).toHaveCount(0);

      // Saving a draft still works.
      await page.getByLabel("Summary").fill("Changed by the contributor.");
      await page.getByRole("button", { name: "Save draft" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Saved as draft" })).toBeVisible();

      // The API refuses too.
      const api = await apiAs("contributor");
      const res = await api.post(`/api/v1/admin/content/programme/${item.id}/publish`);
      expect(res.status()).toBe(403);
      await api.dispose();
    } finally {
      await deleteProgramme(item.id);
    }
  });

  test("a viewer can read the inbox but can't export it", async ({ page, context }, testInfo) => {
    onlyOn(testInfo, DESKTOP);
    await signInContext(context, "viewer");
    await page.goto("/admin/inbox");
    const exportButton = page.getByRole("button", { name: "Export CSV" });
    await expect(exportButton).toHaveAttribute("aria-disabled", "true");
    await expect(exportButton).toHaveAccessibleDescription(/limited to editors and admins/);

    let downloaded = false;
    page.on("download", () => (downloaded = true));
    await exportButton.click({ force: true });
    await page.waitForTimeout(500);
    expect(downloaded).toBe(false);

    const api = await apiAs("viewer");
    const res = await api.get("/api/v1/admin/submissions/export.csv");
    expect(res.status()).toBe(403);
    await api.dispose();

    // No admin-only screens in the menu.
    await expect(page.getByRole("link", { name: "Users and roles" })).toHaveCount(0);
  });
});
