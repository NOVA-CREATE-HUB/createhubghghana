import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { DESKTOP, onlyOn, signInContext, visitorContext } from "./admin-support";

/**
 * A visitor sends the contact form; the message shows up in the CMS inbox and
 * in the CSV export (which follows the inbox filters).
 */

test.describe("forms inbox", () => {
  test("a contact message reaches the inbox and the CSV export", async ({ page, context, browser }, testInfo) => {
    onlyOn(testInfo, DESKTOP);
    const stamp = Date.now().toString(36);
    const email = `e2e-inbox-${stamp}@example.org`;
    const name = `E2E Inbox ${stamp}`;

    // The visitor, in their own browser.
    const visitor = await visitorContext(browser, testInfo);
    const site = await visitor.newPage();
    await site.goto("/contact");
    const form = site.locator('form[id^="contact-"]');
    await form.getByLabel("Your name").fill(name);
    await form.getByLabel("Email address").fill(email);
    await form.getByLabel("What is it about?").fill("Inbox end-to-end test");
    await form.getByLabel("Your message").fill("Sent by the CMS inbox end-to-end test.");
    await form.getByLabel(/CREATE Hub Ghana can store these details/).check();
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(site.getByRole("heading", { name: "Message sent" })).toBeVisible({ timeout: 15_000 });
    await visitor.close();

    // The editor finds it.
    await signInContext(context, "editor");
    await page.goto("/admin/inbox");
    await page.getByRole("button", { name: "Contact message" }).click();
    await expect(page).toHaveURL(/type=contact/);
    await page.getByLabel("Search").fill(email);
    await expect(page).toHaveURL(/q=e2e-inbox-/);
    const row = page.getByRole("link", { name: new RegExp(name) });
    await expect(row).toBeVisible();
    await expect(row).toContainText("New");

    // Export follows the filters, so the file has this one row.
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
    const csv = readFileSync(await download.path(), "utf8");
    expect(csv).toContain(email);
    expect(csv).toContain(name);
    expect(csv.trim().split("\n")).toHaveLength(2);
    await expect(page.getByRole("status").filter({ hasText: /^Exported / })).toBeVisible();

    // Open it and move it into review.
    await row.click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await page.getByRole("button", { name: "Mark as in review" }).click();
    await expect(page.getByText("Currently: In review")).toBeVisible();
  });
});
