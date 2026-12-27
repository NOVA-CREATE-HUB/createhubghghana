import { test, expect, type Page } from "@playwright/test";
import { isDesktop } from "./public-support";

/**
 * Header navigation on every device: desktop uses the inline nav, phones and
 * tablets use the Menu disclosure. Each top-level page must load with one h1
 * and mark itself as current in the navigation.
 */

const TOP_LEVEL = [
  { label: "About", path: "/about" },
  { label: "Programmes", path: "/programmes" },
  { label: "Events", path: "/events" },
  { label: "Impact", path: "/impact" },
  { label: "News and resources", path: "/news" },
  { label: "Contact", path: "/contact" },
];

function menuToggle(page: Page) {
  return page.getByRole("banner").locator("summary");
}

async function openMenu(page: Page) {
  const toggle = menuToggle(page);
  await toggle.click();
  await expect(page.getByRole("banner").getByRole("navigation", { name: "Main" })).toBeVisible();
}

function mainNav(page: Page) {
  return page.getByRole("banner").getByRole("navigation", { name: "Main" });
}

test("the header reaches every section and marks the current page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

  for (const { label, path } of TOP_LEVEL) {
    if (!isDesktop(page)) await openMenu(page);
    await mainNav(page).getByRole("link", { name: label, exact: true }).first().click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    if (!isDesktop(page)) await openMenu(page);
    // The current link may carry extra screen-reader text ("You are here"), so find it by href.
    await expect(mainNav(page).locator(`a[href="${path}"]`).first()).toHaveAttribute("aria-current", "page");
    if (!isDesktop(page)) await menuToggle(page).click();
  }

  // The logo goes home.
  await page.getByRole("banner").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/$/);
});

test("the get involved call to action leads to the four ways to take part", async ({ page }) => {
  await page.goto("/");
  const cta = page.getByRole("banner").getByRole("link", { name: /get involved/i }).first();
  await expect(cta).toHaveAttribute("href", "/get-involved");
  // The site opens the ways to take part in a dialog; the page itself still holds all four.
  await cta.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goto("/get-involved");
  for (const id of ["students", "schools", "volunteers", "partners"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
});

test("footer links work", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await footer.getByRole("link", { name: /sample content/i }).click();
  await expect(page).toHaveURL(/\/sample-content$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("an unknown page shows a helpful not-found page", async ({ page }) => {
  await page.goto("/this-page-does-not-exist");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await expect(page.getByRole("main").getByRole("link").first()).toBeVisible();
});

test.describe("mobile menu", () => {
  test.beforeEach(({ page }) => {
    test.skip(isDesktop(page), "The menu is only shown below the desktop breakpoint");
  });

  test("opens, closes with Escape and returns focus to the toggle", async ({ page }) => {
    await page.goto("/");
    const toggle = menuToggle(page);
    await expect(toggle).toHaveText(/Menu/);
    await toggle.click();
    await expect(toggle).toHaveText(/Close/);
    await expect(mainNav(page).getByRole("link", { name: "Programmes", exact: true })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveText(/Menu/);
    await expect(toggle).toBeFocused();
    await expect(mainNav(page)).toBeHidden();
  });

  test("closes after choosing a page, and shows child links", async ({ page }) => {
    await page.goto("/");
    await openMenu(page);
    await expect(mainNav(page).getByRole("link", { name: "Resources", exact: true })).toBeVisible();
    await mainNav(page).getByRole("link", { name: "Events", exact: true }).click();
    await expect(page).toHaveURL(/\/events$/);
    await expect(mainNav(page)).toBeHidden();
  });

  test("closes when tapping outside it", async ({ page }) => {
    await page.goto("/");
    await openMenu(page);
    await page.getByRole("heading", { level: 1 }).click({ force: true });
    await expect(mainNav(page)).toBeHidden();
  });
});
