import { expect, test } from "@playwright/test";
import { credentials, DESKTOP, onlyOn, PHONE } from "./admin-support";

/**
 * Signing in and out of the CMS. Uses the viewer account so a run never
 * touches the sessions other specs share.
 */

test.describe("CMS sign-in", () => {
  test("a signed-out visitor is sent to the sign-in page and back again", async ({ page }, testInfo) => {
    onlyOn(testInfo, DESKTOP, PHONE);
    await page.goto("/admin/inbox?status=new");
    await expect(page).toHaveURL(/\/admin\/login\?next=/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    const { email, password } = credentials("viewer");
    await page.getByLabel("Email address").fill(email);
    await page.locator("#password").fill(`${password}-wrong`);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("#login-error")).toHaveText(/don't match an active account/);

    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin\/inbox\?status=new$/);
    await expect(page.getByRole("heading", { level: 1, name: "Forms inbox" })).toBeVisible();

    // Sign out from the sidebar (desktop) or the menu drawer (phone).
    const menu = page.getByRole("button", { name: /^Menu/ });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/admin\/login\?signedOut=1/);
    await expect(page.getByText("You've signed out.")).toBeVisible();

    // The old session is gone: the CMS asks for a sign-in again.
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
