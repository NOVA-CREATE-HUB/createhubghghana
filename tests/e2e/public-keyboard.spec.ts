import { test, expect, type Page } from "@playwright/test";
import { CONSENT, expectSubmission, labelled, uniqueEmail } from "./public-support";

/**
 * A keyboard-only journey: skip link, reach the contact page, fill in and
 * send the form without a pointer. Works on touch devices with a keyboard too.
 *
 * WebKit (Safari) only moves focus to links, checkboxes and buttons with
 * Option+Tab unless the user changes a system setting, so it uses Alt+Tab.
 */

function linkTab(browserName: string) {
  return browserName === "webkit" ? "Alt+Tab" : "Tab";
}

async function focused(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return { tag: el?.tagName ?? "", text: el?.textContent?.trim() ?? "", id: el?.id ?? "", href: el?.getAttribute("href") ?? "" };
  });
}

/** Presses Tab until focus lands on something matching, or gives up. */
async function tabTo(page: Page, key: string, match: (f: Awaited<ReturnType<typeof focused>>) => boolean, max = 80) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press(key);
    if (match(await focused(page))) return;
  }
  throw new Error("Focus never reached the target");
}

test("keyboard only: skip link, then send the contact form", async ({ page, browserName }, testInfo) => {
  const TAB = linkTab(browserName);
  await page.goto("/");

  // The first stop is the skip link, and it moves focus past the header.
  await page.keyboard.press(TAB);
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);

  // Reach a Contact link (header or footer) and follow it.
  await tabTo(page, TAB, (f) => f.tag === "A" && f.href === "/contact");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const email = uniqueEmail(testInfo, "keyboard");
  const form = page.locator('form[id^="contact-"]');
  await tabTo(page, TAB, (f) => f.tag === "INPUT" && f.id.endsWith("-name"));
  await expect(form.getByLabel(labelled("Your name"))).toBeFocused();
  await page.keyboard.type("E2E Keyboard User");
  await page.keyboard.press(TAB);
  await expect(form.getByLabel(labelled("Email address"))).toBeFocused();
  await page.keyboard.type(email);
  await page.keyboard.press(TAB);
  await expect(form.getByLabel("Phone (optional)")).toBeFocused();
  await page.keyboard.press(TAB);
  await page.keyboard.type("Sent with the keyboard");
  await page.keyboard.press(TAB);
  await expect(form.getByLabel(labelled("Your message"))).toBeFocused();
  await page.keyboard.type("This message was typed and sent without a mouse.");
  await page.keyboard.press(TAB);
  await expect(form.getByLabel(CONSENT)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(form.getByLabel(CONSENT)).toBeChecked();
  await page.keyboard.press(TAB);
  await expect(form.getByRole("button", { name: "Send message" })).toBeFocused();
  await page.keyboard.press("Enter");

  const status = page.getByRole("status").filter({ hasText: "Message sent" });
  await expect(status).toBeVisible({ timeout: 15_000 });
  await expect(status.getByRole("heading", { name: "Message sent" })).toBeFocused();
  await expectSubmission("contact", email);
});

test("keyboard only: an invalid form moves focus to the error summary", async ({ page, browserName }) => {
  await page.goto("/contact");
  const form = page.locator('form[id^="contact-"]');
  await form.getByLabel(labelled("Your name")).focus();
  await page.keyboard.press("Enter");
  const alert = form.getByRole("alert");
  await expect(alert).toBeFocused();
  // Following an error link puts focus in the field to fix.
  await page.keyboard.press(linkTab(browserName));
  await page.keyboard.press("Enter");
  await expect(form.getByLabel(labelled("Your name"))).toBeFocused();
});
