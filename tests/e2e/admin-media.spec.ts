import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { apiAs, createProgramme, deleteProgramme, DESKTOP, onlyOn, signInContext, uniqueTitle } from "./admin-support";

/**
 * Upload an image from inside an editor's picker. The CMS won't use an image
 * until it has a description (alt text), then the item saves with it.
 */

const IMAGE = readFileSync(path.resolve(__dirname, "../../apps/web/public/brand/create-hub-ghana-logo.png"));

test.describe("media", () => {
  test("upload an image, describe it and use it in a programme", async ({ page, context }, testInfo) => {
    onlyOn(testInfo, DESKTOP);
    const item = await createProgramme("editor", uniqueTitle(testInfo, "Media programme"), "A short summary.");
    const fileName = `e2e-${Date.now().toString(36)}.png`;
    let mediaId: string | null = null;
    try {
      await signInContext(context, "editor");
      await page.goto(`/admin/content/programme/${item.id}`);

      const field = page.getByRole("group", { name: "Main image" });
      await field.getByRole("button", { name: "Choose image" }).click();
      const picker = page.getByRole("dialog", { name: "Choose image" });
      await picker.getByRole("button", { name: "Upload new file" }).click();
      await picker.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: "image/png", buffer: IMAGE });

      // A new image has no description yet, so the CMS asks for one.
      await expect(picker.getByText("This image needs a description before you can use it.")).toBeVisible({ timeout: 20_000 });
      await picker.getByRole("button", { name: "Save description and use image" }).click();
      await expect(picker.getByText("Write a short description of what the image shows")).toBeVisible();
      await picker.getByLabel("Image description (alt text)").fill("The CREATE Hub Ghana logo: a map of Ghana in teal");
      await picker.getByRole("button", { name: "Save description and use image" }).click();
      await expect(picker).toBeHidden();

      await expect(field.getByText(fileName)).toBeVisible();
      await expect(field.getByText("Description: The CREATE Hub Ghana logo")).toBeVisible();
      await expect(page.getByText(/^Saved \d/)).toBeVisible({ timeout: 10_000 });

      const api = await apiAs("editor");
      const saved = (await (await api.get(`/api/v1/admin/content/programme/${item.id}`)).json()) as { draft: { heroMediaId: string | null } };
      mediaId = saved.draft.heroMediaId;
      expect(mediaId).toBeTruthy();
      const media = (await (await api.get(`/api/v1/admin/media/${mediaId}`)).json()) as { alt: string; originalFilename: string };
      expect(media.alt).toBe("The CREATE Hub Ghana logo: a map of Ghana in teal");
      expect(media.originalFilename).toBe(fileName);
      await api.dispose();
    } finally {
      await deleteProgramme(item.id);
      if (mediaId) {
        const admin = await apiAs("admin");
        await admin.delete(`/api/v1/admin/media/${mediaId}`);
        await admin.dispose();
      }
    }
  });
});
