import { defineConfig, devices } from "@playwright/test";

/**
 * QA runs against an already-running server (dev or `pnpm start`).
 * BASE_URL defaults to the local dev server.
 *
 * `qa` holds the site-wide checks: link crawl, axe, overflow at every width.
 * Those run once, on desktop Chromium, because they iterate widths themselves.
 * `e2e-*` projects run the user-journey specs on a phone, a tablet and desktop,
 * across Chromium and WebKit (Safari is a large share of mobile in Ghana).
 */
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  timeout: 60_000,
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "qa", testMatch: /qa\/.*\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "e2e-desktop", testMatch: /e2e\/.*\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "e2e-tablet", testMatch: /e2e\/.*\.spec\.ts/, use: { ...devices["iPad (gen 7)"] } },
    { name: "e2e-phone-webkit", testMatch: /e2e\/.*\.spec\.ts/, use: { ...devices["iPhone 13"] } },
    { name: "e2e-phone-android", testMatch: /e2e\/.*\.spec\.ts/, use: { ...devices["Pixel 7"] } },
    { name: "backend", testMatch: /backend\/.*\.spec\.ts/, use: { ...devices["Desktop Chrome"] } },
  ],
});
