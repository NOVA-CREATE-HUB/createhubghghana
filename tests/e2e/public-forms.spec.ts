import { test, expect, type Locator, type Page } from "@playwright/test";
import { CONSENT, expectErrorSummary, expectSubmission, expectSuccess, labelled, tick, uniqueEmail } from "./public-support";

/**
 * Every public form, end to end: fill it as a visitor would, submit, see the
 * success panel (with focus moved to it), then confirm the submission reached
 * the CMS inbox through the admin API. Each form also has a validation path.
 */

const PHONE = "024 123 4567";

function form(page: Page, idPrefix: string): Locator {
  return page.locator(`form[id^="${idPrefix}-"]`);
}

async function choose(scope: Locator, label: string, option: string | { index: number }) {
  const select = scope.getByLabel(labelled(label));
  await select.selectOption(option);
}

test.describe("contact form", () => {
  test("sends a message that reaches the inbox", async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo, "contact");
    await page.goto("/contact");
    const f = form(page, "contact");
    await f.getByLabel("Your name").fill("E2E Contact Tester");
    await f.getByLabel("Email address").fill(email);
    await f.getByLabel("Phone (optional)").fill(PHONE);
    await f.getByLabel("What is it about?").fill("Automated test message");
    await f.getByLabel("Your message").fill("This message was sent by an automated end-to-end test.");
    await tick(f, CONSENT);
    await f.getByRole("button", { name: "Send message" }).click();

    await expectSuccess(page.locator("main"), "Message sent");
    const sub = await expectSubmission("contact", email);
    expect(sub.name).toBe("E2E Contact Tester");
  });

  test("shows an error summary and marks the missing fields", async ({ page }) => {
    await page.goto("/contact");
    const f = form(page, "contact");
    await f.getByLabel("Email address").fill("not-an-email");
    await f.getByRole("button", { name: "Send message" }).click();

    const name = f.getByLabel("Your name");
    await expectErrorSummary(f, [name, f.getByLabel("Email address"), f.getByLabel("What is it about?"), f.getByLabel("Your message")]);
    // Each summary entry links to its field.
    await f.getByRole("alert").getByRole("link").first().click();
    await expect(name).toBeFocused();
    // Nothing was sent.
    await expect(page.getByRole("status")).toHaveCount(0);
  });
});

test.describe("student application (get involved)", () => {
  test("an under-18 applies with a guardian's consent", async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo, "student");
    await page.goto("/get-involved#students");
    const f = form(page, "students");
    await choose(f, "Which programme do you want to join?", { index: 1 });
    await f.getByLabel("Your full name").fill("E2E Student Tester");
    await f.getByLabel("Email address").fill(email);

    // Guardian fields are hidden until the visitor says they are under 18.
    const guardianName = f.getByLabel("Parent or guardian's full name");
    await expect(guardianName).toBeHidden();
    await tick(f, "Under 18");
    await expect(guardianName).toBeVisible();
    await guardianName.fill("E2E Guardian");
    await f.getByLabel("Parent or guardian's phone").fill(PHONE);
    await tick(f, /My parent or guardian has read this form/);

    await choose(f, "Where are you studying?", "shs");
    await choose(f, "Region", "Western North");
    await f.getByLabel("Why do you want to join?").fill("I want to learn to build robots and start a business.");
    await tick(f, CONSENT);
    await f.getByRole("button", { name: "Send my application" }).click();

    await expectSuccess(page.locator("#students"), "Application received");
    await expectSubmission("student_application", email);
  });

  test("asks for guardian details when the applicant is under 18", async ({ page }) => {
    await page.goto("/get-involved#students");
    const f = form(page, "students");
    await tick(f, "Under 18");
    await f.getByRole("button", { name: "Send my application" }).click();
    // Guardian errors appear on the first submit, alongside the other missing fields.
    await expectErrorSummary(f, [
      f.getByLabel(labelled("Your full name")),
      f.getByLabel(labelled("Parent or guardian's full name")),
      f.getByLabel(labelled("Parent or guardian's phone")),
    ]);
  });
});

test.describe("school interest (programme page)", () => {
  test("a school registers interest in CHSSET", async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo, "school");
    await page.goto("/programmes/chsset");
    await page.getByRole("link", { name: /Register your school's interest/ }).first().click();
    await expect(page).toHaveURL(/#apply$/);

    const f = form(page, "apply");
    await f.getByLabel("School name").fill("E2E Senior High School");
    await f.getByLabel("Your name").fill("E2E Head Teacher");
    await choose(f, "Your role at the school", "head_teacher");
    await f.getByLabel("Email address").fill(email);
    await choose(f, "Region", "Ashanti");
    await tick(f, "Senior high (SHS)");
    await f.getByLabel("Roughly how many students? (optional)").fill("120");
    await tick(f, CONSENT);
    await f.getByRole("button", { name: "Register your school's interest" }).click();

    await expectSuccess(page.locator("#apply"), /your school is on our list/);
    await expectSubmission("school_interest", email);
  });

  test("requires the school's details", async ({ page }) => {
    await page.goto("/get-involved#schools");
    const f = form(page, "schools");
    await f.getByRole("button", { name: "Register your school's interest" }).click();
    await expectErrorSummary(f, [f.getByLabel("School name"), f.getByLabel("Email address")]);
  });
});

test.describe("volunteer form", () => {
  test("a volunteer offers their time", async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo, "volunteer");
    await page.goto("/get-involved#volunteers");
    const f = form(page, "volunteers");
    await f.getByLabel("Your full name").fill("E2E Volunteer");
    await f.getByLabel("Email address").fill(email);
    await choose(f, "Region you live in", "Greater Accra");
    await f.getByLabel("What do you do? (optional)").fill("Software developer");
    await f.getByRole("group", { name: /Which areas could you help with/ }).getByRole("checkbox").first().check();
    await tick(f, "Weekends");
    await tick(f, CONSENT);
    await f.getByRole("button", { name: "Offer to volunteer" }).click();

    await expectSuccess(page.locator("#volunteers"), "Thank you for offering your time");
    await expectSubmission("volunteer", email);
  });

  test("needs consent before sending", async ({ page }, testInfo) => {
    await page.goto("/get-involved#volunteers");
    const f = form(page, "volunteers");
    await f.getByLabel("Your full name").fill("E2E Volunteer");
    await f.getByLabel("Email address").fill(uniqueEmail(testInfo, "volunteer-invalid"));
    await choose(f, "Region you live in", "Greater Accra");
    await tick(f, "Flexible");
    await f.getByRole("button", { name: "Offer to volunteer" }).click();
    await expectErrorSummary(f, [f.getByLabel(CONSENT)]);
  });
});

test.describe("partnership enquiry", () => {
  test("an organisation sends an enquiry", async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo, "partner");
    await page.goto("/partners#enquiry");
    const f = form(page, "enquiry");
    await f.getByLabel("Organisation name").fill("E2E Test Organisation");
    await f.getByLabel("Organisation website (optional)").fill("https://example.org");
    await f.getByLabel("Your name").fill("E2E Partner");
    await f.getByLabel("Email address").fill(email);
    await tick(f, /In-kind support/);
    await f.getByLabel("Tell us what you have in mind").fill("We would like to donate laptops for a CREATE club.");
    await tick(f, CONSENT);
    await f.getByRole("button", { name: "Send enquiry" }).click();

    await expectSuccess(page.locator("#enquiry"), "Enquiry sent");
    await expectSubmission("partnership", email);
  });

  test("rejects a website that isn't a full link", async ({ page }) => {
    await page.goto("/partners#enquiry");
    const f = form(page, "enquiry");
    const site = f.getByLabel("Organisation website (optional)");
    await site.fill("example");
    await f.getByRole("button", { name: "Send enquiry" }).click();
    await expectErrorSummary(f, [site, f.getByLabel("Organisation name")]);
  });
});

test.describe("event registration", () => {
  const EVENT = "/events/chsset-2027-kumasi-summit";

  test("a student registers for an upcoming event", async ({ page }, testInfo) => {
    const email = uniqueEmail(testInfo, "event");
    await page.goto(EVENT);
    const f = form(page, "register");
    await f.getByLabel("Your full name").fill("E2E Event Guest");
    await f.getByLabel("Email address").fill(email);
    await choose(f, "You're coming as a", "teacher");
    await tick(f, "18 or older");
    await tick(f, CONSENT);
    await f.getByRole("button", { name: "Register for this event" }).click();

    await expectSuccess(page.locator("#register"), "You're registered");
    await expectSubmission("event_registration", email);
  });

  test("needs an email or a phone number", async ({ page }) => {
    await page.goto(EVENT);
    const f = form(page, "register");
    await f.getByLabel("Your full name").fill("E2E Event Guest");
    await choose(f, "You're coming as a", "student");
    await tick(f, "18 or older");
    await tick(f, CONSENT);
    await f.getByRole("button", { name: "Register for this event" }).click();
    await expect(f.getByRole("alert")).toBeVisible();
    await expect(f.getByRole("alert")).toBeFocused();
  });
});
