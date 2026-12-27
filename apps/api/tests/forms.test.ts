import { contentDetailSchema, submissionDetailSchema, submissionListResponseSchema, submitFormResponseSchema } from "@create/contract";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/db/client";
import { formSubmissions } from "../src/db/schema";
import { app, del, get, loginAs, patch, post, recordRevalidations, resetDb, testIp } from "./helpers/api";
import { contactForm, eventDraft, programmeDraft } from "./helpers/fixtures";

let editor: string;
let admin: string;
let programmeId: string;
let eventId: string;
let closedEventId: string;
recordRevalidations();

async function publish(type: string, title: string, draft: Record<string, unknown>) {
  const created = contentDetailSchema.parse((await post(`/v1/admin/content/${type}`, { title, draft }, { cookie: editor })).json);
  const res = await post(`/v1/admin/content/${type}/${created.id}/publish`, undefined, { cookie: editor });
  expect(res.status).toBe(200);
  return created.id;
}

beforeAll(async () => {
  await resetDb();
  editor = (await loginAs("editor")).cookie;
  admin = (await loginAs("admin")).cookie;
  programmeId = await publish("programme", "Open programme", programmeDraft("Open programme"));
  eventId = await publish("event", "Small event", eventDraft({ capacity: 1 }));
  closedEventId = await publish("event", "Closed event", eventDraft({ registrationOpen: false }));
});

const submit = (type: string, body: unknown, ip: string) => post(`/v1/forms/${type}`, body, { ip, cookie: undefined });

describe("public forms", () => {
  it("stores a valid contact message and ignores client-supplied status, role and created_by", async () => {
    const res = await submit("contact", { ...contactForm(), status: "accepted", role: "admin", created_by: "x", isDemo: true }, testIp(1));
    expect(res.status).toBe(200);
    expect(submitFormResponseSchema.parse(res.json).ok).toBe(true);
    const [row] = await db().select().from(formSubmissions).where(eq(formSubmissions.type, "contact"));
    expect(row.status).toBe("new");
    expect(row.isDemo).toBe(false);
    expect(row.payload).not.toHaveProperty("status");
    expect(row.payload).not.toHaveProperty("role");
    expect(row.payload).not.toHaveProperty("created_by");
    expect(row.ipHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("returns field errors in a form-friendly shape", async () => {
    const res = await submit("contact", { name: "", email: "not-an-email", message: "hi" }, testIp(2));
    expect(res.status).toBe(400);
    expect(res.json.error?.code).toBe("VALIDATION");
    expect(Object.keys(res.json.error?.fields ?? {})).toEqual(expect.arrayContaining(["name", "email", "subject", "message", "consent"]));
  });

  it("accepts a filled honeypot with a fake success and stores nothing", async () => {
    const before = await db().select().from(formSubmissions);
    const res = await submit("contact", contactForm({ website: "http://spam.example" }), testIp(3));
    expect(res.status).toBe(200);
    expect(await db().select().from(formSubmissions)).toHaveLength(before.length);
  });

  it("rate limits each IP to 10 submissions per 10 minutes", async () => {
    let status = 0;
    for (let i = 0; i < 11; i++) status = (await submit("contact", contactForm(), testIp(4))).status;
    expect(status).toBe(429);
  });

  it("normalises Ghana phone numbers and rejects others", async () => {
    const ok = await submit("contact", contactForm({ phone: "024 123 4567" }), testIp(5));
    expect(ok.status).toBe(200);
    const [row] = await db().select().from(formSubmissions).where(eq(formSubmissions.ipHash, (await db().select().from(formSubmissions)).at(-1)?.ipHash ?? ""));
    expect(row).toBeDefined();
    const bad = await submit("contact", contactForm({ phone: "12345" }), testIp(5));
    expect(bad.json.error?.fields?.phone).toMatch(/Ghana/);
  });

  it("needs a parent or guardian for under-18 applicants", async () => {
    const base = {
      programmeId,
      fullName: "Kofi Test",
      phone: "0241234567",
      ageGroup: "under_18",
      schoolLevel: "shs",
      region: "Ashanti",
      motivation: "I want to learn how to build robots and code.",
      consent: true,
    };
    const missing = await submit("student_application", base, testIp(6));
    expect(missing.status).toBe(400);
    expect(missing.json.error?.fields).toMatchObject({
      guardianName: expect.any(String),
      guardianPhone: expect.any(String),
      guardianConsent: expect.any(String),
    });
    const ok = await submit(
      "student_application",
      { ...base, guardianName: "Parent Test", guardianPhone: "+233 24 000 0000", guardianConsent: true },
      testIp(6),
    );
    expect(ok.status).toBe(200);
  });

  it("checks programmes and events exist, are open and have space", async () => {
    const unknown = await submit("school_interest", { schoolName: "Test SHS", contactName: "Teacher Test", role: "teacher", email: "t@example.org", region: "Volta", schoolLevel: "shs", programmeId: "00000000-0000-4000-8000-000000000000", consent: true }, testIp(7));
    expect(unknown.json.error?.fields?.programmeId).toBeTruthy();
    const reg = (id: string) => ({ eventId: id, fullName: "Esi Test", email: "esi@example.org", attendeeType: "teacher", ageGroup: "18_plus", consent: true });
    expect((await submit("event_registration", reg(closedEventId), testIp(8))).json.error?.fields?.eventId).toMatch(/closed/);
    expect((await submit("event_registration", reg(eventId), testIp(8))).status).toBe(200);
    const event = await get(`/v1/public/content/event?ids=${eventId}`);
    expect((event.json.items as { registration: unknown }[])[0].registration).toEqual({ count: 1, placesLeft: 0 });
    const byEvent = submissionListResponseSchema.parse((await get(`/v1/admin/submissions?eventId=${eventId}`, { cookie: editor })).json);
    expect(byEvent.total).toBe(1);
    expect((await submit("event_registration", reg(eventId), testIp(8))).json.error?.fields?.eventId).toMatch(/full/);
  });

  it("returns 400 for unknown form types and non-object bodies", async () => {
    expect((await submit("nonsense", contactForm(), testIp(9))).status).toBe(400);
    expect((await post("/v1/forms/contact", undefined, { raw: "[1,2]", headers: { "content-type": "application/json" }, ip: testIp(9) })).status).toBe(400);
  });

  it("rejects oversized bodies with 413", async () => {
    const res = await submit("contact", contactForm({ message: "x".repeat(40_000) }), testIp(10));
    expect(res.status).toBe(413);
  });
});

describe("submissions inbox", () => {
  it("lists with filters and counts, updates status and notes, and lets admins erase", async () => {
    const list = submissionListResponseSchema.parse((await get("/v1/admin/submissions?type=contact&pageSize=50", { cookie: editor })).json);
    expect(list.total).toBeGreaterThan(0);
    expect(list.counts.new).toBe(list.total);
    const id = list.items[0].id;
    const today = new Date().toISOString().slice(0, 10);
    const ranged = submissionListResponseSchema.parse((await get(`/v1/admin/submissions?from=${today}&to=${today}&q=Ama`, { cookie: editor })).json);
    expect(ranged.items.length).toBeGreaterThan(0);

    const updated = await patch(`/v1/admin/submissions/${id}`, { status: "in_review", notes: "Called back" }, { cookie: editor });
    const detail = submissionDetailSchema.parse(updated.json);
    expect(detail.status).toBe("in_review");
    expect(detail.notes).toBe("Called back");
    expect(submissionDetailSchema.parse((await get(`/v1/admin/submissions/${id}`, { cookie: editor })).json).updatedBy?.name).toBe("Test editor");

    expect((await del(`/v1/admin/submissions/${id}`, { cookie: editor })).status).toBe(403);
    expect((await del(`/v1/admin/submissions/${id}`, { cookie: admin })).status).toBe(200);
    expect((await get(`/v1/admin/submissions/${id}`, { cookie: admin })).status).toBe(404);
  });

  it("exports CSV with a BOM, escaping and formula-injection guards", async () => {
    await submit("contact", contactForm({ phone: "024 123 4567", name: "=HYPERLINK(\"http://evil\")", subject: 'Quote "and", comma', message: "Line one\nline two is long enough" }), testIp(11));
    const res = await get("/v1/admin/submissions/export.csv?type=contact", { cookie: editor });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/csv/);
    expect(res.headers.get("content-disposition")).toMatch(/attachment; filename="submissions-contact-/);
    const raw = await app.request("/v1/admin/submissions/export.csv?type=contact", { headers: { cookie: editor } });
    expect([...new Uint8Array(await raw.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(res.text).toContain(`"'=HYPERLINK(""http://evil"")"`);
    expect(res.text).toContain(`"Quote ""and"", comma"`);
    expect(res.text).toContain(`"Line one\nline two is long enough"`);
    expect(res.text).toContain("'+233241234567");
  });
});
