import {
  auditListResponseSchema,
  contentDetailSchema,
  dashboardResponseSchema,
  revisionDetailSchema,
  singletonDetailSchema,
  singletonPublishResponseSchema,
  userListResponseSchema,
  userSchema,
} from "@create/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/db/client";
import { singletons } from "../src/db/schema";
import { del, get, loginAs, patch, post, recordRevalidations, resetDb } from "./helpers/api";
import { programmeDraft } from "./helpers/fixtures";

let admin: { cookie: string; user: { id: string } };
let editor: string;
let contributor: string;
let viewer: string;
recordRevalidations();

beforeAll(async () => {
  await resetDb();
  admin = await loginAs("admin");
  editor = (await loginAs("editor")).cookie;
  contributor = (await loginAs("contributor")).cookie;
  viewer = (await loginAs("viewer")).cookie;
  const navigation = { header: [], headerCta: null, footer: [], legal: [] };
  await db().insert(singletons).values({ key: "navigation", draft: navigation, published: navigation, status: "published" });
});

const PROGRAMMES = "/v1/admin/content/programme";
const EXPORT = "/v1/admin/submissions/export.csv";
const NAVIGATION = "/v1/admin/singletons/navigation";
const SUBMISSIONS = "/v1/admin/submissions";
const USERS = "/v1/admin/users";

const ADMIN_ENDPOINTS: [string, string][] = [
  ["GET", "/v1/admin/dashboard"],
  ["GET", PROGRAMMES],
  ["POST", PROGRAMMES],
  ["GET", "/v1/admin/media"],
  ["GET", SUBMISSIONS],
  ["GET", EXPORT],
  ["GET", USERS],
  ["GET", "/v1/admin/audit"],
  ["GET", "/v1/admin/singletons/homepage"],
  ["PATCH", "/v1/admin/singletons/homepage"],
];

describe("unauthenticated", () => {
  it.each(ADMIN_ENDPOINTS)("%s %s returns 401", async (method, path) => {
    const { call } = await import("./helpers/api");
    const res = await call(method, path, method === "GET" ? {} : { body: { title: "x", expectedUpdatedAt: "2020-01-01T00:00:00Z", draft: {} } });
    expect(res.status).toBe(401);
    expect(res.json.error?.code).toBe("UNAUTHENTICATED");
  });
});

describe("contributor", () => {
  it("can create and edit drafts but cannot publish, unpublish or reorder", async () => {
    const created = await post(PROGRAMMES, { title: "Contributor draft", draft: programmeDraft("Contributor draft") }, { cookie: contributor });
    expect(created.status).toBe(201);
    const item = contentDetailSchema.parse(created.json);
    expect((await post(`/v1/admin/content/programme/${item.id}/publish`, undefined, { cookie: contributor })).status).toBe(403);
    expect((await post(`/v1/admin/content/programme/${item.id}/unpublish`, undefined, { cookie: contributor })).status).toBe(403);
    expect((await post("/v1/admin/content/programme/reorder", { ids: [item.id] }, { cookie: contributor })).status).toBe(403);
  });

  it("cannot change the slug of a live item", async () => {
    const created = contentDetailSchema.parse(
      (await post(PROGRAMMES, { title: "Live item", draft: programmeDraft("Live item") }, { cookie: editor })).json,
    );
    await post(`/v1/admin/content/programme/${created.id}/publish`, undefined, { cookie: editor });
    const res = await patch(
      `/v1/admin/content/programme/${created.id}`,
      { expectedUpdatedAt: created.updatedAt, draft: created.draft, slug: "new-slug" },
      { cookie: contributor },
    );
    expect(res.status).toBe(403);
  });

  it("cannot edit settings, export submissions or read the audit log", async () => {
    expect((await get(EXPORT, { cookie: contributor })).status).toBe(403);
    expect((await get("/v1/admin/audit", { cookie: contributor })).status).toBe(403);
    const nav = singletonDetailSchema.parse((await get(NAVIGATION, { cookie: contributor })).json);
    const res = await patch(NAVIGATION, { expectedUpdatedAt: nav.updatedAt, draft: nav.draft }, { cookie: contributor });
    expect(res.status).toBe(403);
  });
});

describe("viewer", () => {
  it("can read the CMS and inbox but cannot export or change anything", async () => {
    expect((await get(SUBMISSIONS, { cookie: viewer })).status).toBe(200);
    expect((await get(PROGRAMMES, { cookie: viewer })).status).toBe(200);
    const dash = dashboardResponseSchema.parse((await get("/v1/admin/dashboard", { cookie: viewer })).json);
    expect(dash.recentActivity).toEqual([]);
    expect(dash.submissions.newByType.contact).toBe(0);
    expect(dash.partnersPendingApproval).toBe(0);
    expect((await get(EXPORT, { cookie: viewer })).status).toBe(403);
    expect((await post(PROGRAMMES, { title: "Nope" }, { cookie: viewer })).status).toBe(403);
  });
});

describe("editor", () => {
  it("edits and publishes navigation, but not site settings or users", async () => {
    const nav = singletonDetailSchema.parse((await get(NAVIGATION, { cookie: editor })).json);
    const draft = {
      ...nav.draft,
      headerCta: { label: "Get involved", href: "/get-involved" },
      header: [
        { label: "About", href: "/about", children: [{ label: "Team", href: "/team", hidden: true }] },
        { label: "Secret", href: "/secret", hidden: true },
      ],
      footer: [{ heading: "More", links: [{ label: "Old", href: "/old", hidden: true }] }],
    };
    const saved = await patch(NAVIGATION, { expectedUpdatedAt: nav.updatedAt, draft }, { cookie: editor });
    expect(saved.status).toBe(200);
    const stale = await patch(NAVIGATION, { expectedUpdatedAt: nav.updatedAt, draft: { ...draft, legal: [] , footer: [{ heading: "X", links: [] }] } }, { cookie: editor });
    expect(stale.status).toBe(409);
    const published = singletonPublishResponseSchema.parse((await post("/v1/admin/singletons/navigation/publish", undefined, { cookie: editor })).json);
    expect(published.tags).toEqual(["navigation"]);
    const pub = await get("/v1/public/singletons/navigation");
    const data = pub.json.data as { headerCta: { label: string }; header: { label: string; children: unknown[] }[]; footer: { links: unknown[] }[] };
    expect(data.headerCta.label).toBe("Get involved");
    expect(data.header.map((h) => h.label)).toEqual(["About"]);
    expect(data.header[0].children).toEqual([]);
    expect(data.footer[0].links).toEqual([]);
    const admin = singletonDetailSchema.parse((await get(NAVIGATION, { cookie: editor })).json);
    expect(admin.draft.header as unknown[]).toHaveLength(2);

    const revisions = await get("/v1/admin/singletons/navigation/revisions", { cookie: editor });
    const first = (revisions.json.items as { id: string }[])[0];
    const NAV_REVISIONS = "/v1/admin/singletons/navigation/revisions";
    const viewed = revisionDetailSchema.parse((await get(`${NAV_REVISIONS}/${first.id}`, { cookie: viewer })).json);
    expect(viewed.slug).toBeNull();
    expect((viewed.payload as { header: unknown[] }).header).toHaveLength(2);
    expect((await get(`/v1/admin/singletons/homepage/revisions/${first.id}`, { cookie: editor })).status).toBe(404);
    expect((await get(`${NAV_REVISIONS}/not-a-uuid`, { cookie: editor })).status).toBe(400);
    expect((await get(`${NAV_REVISIONS}/${first.id}`)).status).toBe(401);
    expect((await post(`/v1/admin/singletons/navigation/revisions/${first.id}/restore`, undefined, { cookie: editor })).status).toBe(200);

    expect((await patch("/v1/admin/singletons/site_settings", { expectedUpdatedAt: nav.updatedAt, draft: {} }, { cookie: editor })).status).toBe(403);
    expect((await get(USERS, { cookie: editor })).status).toBe(403);
    expect(auditListResponseSchema.parse((await get("/v1/admin/audit?entityType=singleton", { cookie: editor })).json).total).toBeGreaterThan(0);
  });

  it("gets 404 (not 500) for a singleton that was never created", async () => {
    expect((await get("/v1/public/singletons/homepage")).status).toBe(404);
  });
});

describe("admin: users", () => {
  it("creates, updates and deletes users, and protects the last admin", async () => {
    const created = await post(USERS, { email: "New.Person@Test.example", name: "New person", role: "viewer", password: "a sufficiently long one" }, { cookie: admin.cookie });
    expect(created.status).toBe(201);
    const user = userSchema.parse(created.json);
    expect(user.email).toBe("new.person@test.example");

    const dup = await post(USERS, { email: "new.person@test.example", name: "Dup", role: "viewer", password: "a sufficiently long one" }, { cookie: admin.cookie });
    expect(dup.status).toBe(409);
    const weak = await post(USERS, { email: "weak@test.example", name: "Weak", role: "viewer", password: "short" }, { cookie: admin.cookie });
    expect(weak.status).toBe(400);
    expect(weak.json.error?.fields?.password).toBeTruthy();

    const promoted = await patch(`/v1/admin/users/${user.id}`, { role: "editor", isActive: false }, { cookie: admin.cookie });
    expect(userSchema.parse(promoted.json).role).toBe("editor");

    const demoteSelf = await patch(`/v1/admin/users/${admin.user.id}`, { role: "viewer" }, { cookie: admin.cookie });
    expect(demoteSelf.status).toBe(409);
    expect((await del(`/v1/admin/users/${admin.user.id}`, { cookie: admin.cookie })).status).toBe(409);

    const list = userListResponseSchema.parse((await get(USERS, { cookie: admin.cookie })).json);
    expect(list.items.length).toBeGreaterThanOrEqual(5);
    expect((await del(`/v1/admin/users/${user.id}`, { cookie: admin.cookie })).status).toBe(200);
    expect((await patch(`/v1/admin/users/${user.id}`, { name: "Gone" }, { cookie: admin.cookie })).status).toBe(404);
  });
});
