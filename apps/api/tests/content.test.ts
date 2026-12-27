import {
  contentDetailSchema,
  contentListResponseSchema,
  publicItemResponseSchema,
  publicListResponseSchema,
  publishResponseSchema,
  revisionDetailSchema,
  revisionListResponseSchema,
  saveResponseSchema,
} from "@create/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { del, get, loginAs, patch, post, recordRevalidations, resetDb } from "./helpers/api";
import { programmeDraft } from "./helpers/fixtures";

let editor: string;
let contributor: string;
let admin: string;
const revalidations = recordRevalidations();

beforeAll(async () => {
  await resetDb();
  editor = (await loginAs("editor")).cookie;
  contributor = (await loginAs("contributor")).cookie;
  admin = (await loginAs("admin")).cookie;
});

const BASE = "/v1/admin/content/programme";
const CODING_CLUB = "Coding club";

async function createProgramme(title: string, cookie = editor) {
  const res = await post(BASE, { title, draft: programmeDraft(title) }, { cookie });
  expect(res.status).toBe(201);
  return contentDetailSchema.parse(res.json);
}

describe("draft → publish → public", () => {
  it("publishes, shows on the public API, keeps drafts private, and unpublish hides it", async () => {
    const item = await createProgramme(CODING_CLUB);
    expect(item.status).toBe("draft");
    expect(item.slug).toBe("coding-club");
    expect((await get(`/v1/public/content/programme/${item.slug}`)).status).toBe(404);

    const published = await post(`${BASE}/${item.id}/publish`, undefined, { cookie: editor });
    expect(published.status).toBe(200);
    const body = publishResponseSchema.parse(published.json);
    expect(body.item.status).toBe("published");
    expect(body.revalidated).toBe(true);
    expect(body.tags).toEqual(["programme", "programme:coding-club"]);
    expect(revalidations.at(-1)).toEqual(["programme", "programme:coding-club"]);

    const pub = await get(`/v1/public/content/programme/${item.slug}`);
    expect(publicItemResponseSchema.parse(pub.json).item.data.title).toBe(CODING_CLUB);

    const save = await patch(
      `${BASE}/${item.id}`,
      { expectedUpdatedAt: body.item.updatedAt, draft: { ...body.item.draft, title: "Coding club 2" } },
      { cookie: editor },
    );
    expect(save.status).toBe(200);
    expect(saveResponseSchema.parse(save.json).status).toBe("changed");
    const stillOld = await get(`/v1/public/content/programme/${item.slug}`);
    expect(publicItemResponseSchema.parse(stillOld.json).item.data.title).toBe(CODING_CLUB);

    await post(`${BASE}/${item.id}/publish`, undefined, { cookie: editor });
    const fresh = await get(`/v1/public/content/programme/${item.slug}`);
    expect(publicItemResponseSchema.parse(fresh.json).item.data.title).toBe("Coding club 2");

    const off = await post(`${BASE}/${item.id}/unpublish`, undefined, { cookie: editor });
    expect(publishResponseSchema.parse(off.json).item.status).toBe("draft");
    expect((await get(`/v1/public/content/programme/${item.slug}`)).status).toBe(404);
    const list = publicListResponseSchema.parse((await get("/v1/public/content/programme")).json);
    expect(list.items.find((i) => i.id === item.id)).toBeUndefined();
  });

  it("refuses to publish an incomplete draft and names the fields", async () => {
    const res = await post(BASE, { title: "Half done" }, { cookie: editor });
    const id = contentDetailSchema.parse(res.json).id;
    const publish = await post(`${BASE}/${id}/publish`, undefined, { cookie: editor });
    expect(publish.status).toBe(400);
    expect(publish.json.error?.code).toBe("VALIDATION");
    expect(publish.json.error?.fields?.summary).toBeTruthy();
  });

  it("requires recorded consent before a story can be published", async () => {
    const res = await post(
      "/v1/admin/content/story",
      { title: "A story", draft: { summary: "Summary", consentObtained: false } },
      { cookie: editor },
    );
    const id = contentDetailSchema.parse(res.json).id;
    const publish = await post(`/v1/admin/content/story/${id}/publish`, undefined, { cookie: editor });
    expect(publish.status).toBe(400);
    expect(publish.json.error?.fields?.consentObtained).toMatch(/consent/i);
  });

  it("rejects references to media that doesn't exist", async () => {
    const item = await createProgramme("Bad media");
    const res = await patch(
      `${BASE}/${item.id}`,
      { expectedUpdatedAt: item.updatedAt, draft: { ...item.draft, heroMediaId: "00000000-0000-4000-8000-000000000000" } },
      { cookie: editor },
    );
    expect(res.status).toBe(400);
    expect(res.json.error?.fields?.heroMediaId).toBeTruthy();
  });
});

describe("autosave concurrency", () => {
  it("rejects a stale write with 409 and accepts a retried identical write", async () => {
    const item = await createProgramme("Concurrent");
    const first = await patch(
      `${BASE}/${item.id}`,
      { expectedUpdatedAt: item.updatedAt, draft: { ...item.draft, summary: "Tab A" } },
      { cookie: editor },
    );
    expect(first.status).toBe(200);

    const retry = await patch(
      `${BASE}/${item.id}`,
      { expectedUpdatedAt: item.updatedAt, draft: { ...item.draft, summary: "Tab A" } },
      { cookie: editor },
    );
    expect(retry.status).toBe(200);
    expect(retry.json.updatedAt).toBe(first.json.updatedAt);

    const stale = await patch(
      `${BASE}/${item.id}`,
      { expectedUpdatedAt: item.updatedAt, draft: { ...item.draft, summary: "Tab B" } },
      { cookie: contributor },
    );
    expect(stale.status).toBe(409);
    expect(stale.json.error?.code).toBe("CONFLICT");
    expect(stale.json.error?.details?.updatedAt).toBe(first.json.updatedAt);
  });

  it("returns 400 for a malformed expectedUpdatedAt", async () => {
    const item = await createProgramme("Bad date");
    const res = await patch(`${BASE}/${item.id}`, { expectedUpdatedAt: "yesterday", draft: item.draft }, { cookie: editor });
    expect(res.status).toBe(400);
  });
});

describe("lists, slugs, revisions and housekeeping", () => {
  it("lists with search, status filter and pagination", async () => {
    await createProgramme("Searchable robotics");
    const res = await get(`${BASE}?q=robotics&status=draft&pageSize=5`, { cookie: contributor });
    const page = contentListResponseSchema.parse(res.json);
    expect(page.items.map((i) => i.title)).toContain("Searchable robotics");
    expect(page.pageSize).toBe(5);
  });

  it("makes slugs unique on create and rejects a taken slug on edit", async () => {
    const a = await createProgramme("Same name");
    const b = await createProgramme("Same name");
    expect(b.slug).toBe("same-name-2");
    const clash = await patch(`${BASE}/${b.id}`, { expectedUpdatedAt: b.updatedAt, draft: b.draft, slug: a.slug }, { cookie: editor });
    expect(clash.status).toBe(409);
    expect(clash.json.error?.fields?.slug).toBeTruthy();
  });

  it("snapshots a revision on publish and restores it into the draft", async () => {
    const item = await createProgramme("Versioned");
    await post(`${BASE}/${item.id}/publish`, undefined, { cookie: editor });
    const current = contentDetailSchema.parse((await get(`${BASE}/${item.id}`, { cookie: editor })).json);
    await patch(`${BASE}/${item.id}`, { expectedUpdatedAt: current.updatedAt, draft: { ...current.draft, title: "Versioned v2" } }, { cookie: editor });

    const revisions = revisionListResponseSchema.parse((await get(`${BASE}/${item.id}/revisions`, { cookie: editor })).json);
    expect(revisions.items).toHaveLength(1);
    const detail = revisionDetailSchema.parse((await get(`${BASE}/${item.id}/revisions/${revisions.items[0].id}`, { cookie: editor })).json);
    expect(detail.payload.title).toBe("Versioned");

    const restored = await post(`${BASE}/${item.id}/revisions/${revisions.items[0].id}/restore`, undefined, { cookie: contributor });
    const after = contentDetailSchema.parse(restored.json);
    expect(after.draft.title).toBe("Versioned");
    expect(after.status).toBe("published");
  });

  it("duplicates, archives, unarchives, reorders and deletes", async () => {
    const item = await createProgramme("Original");
    const copy = contentDetailSchema.parse((await post(`${BASE}/${item.id}/duplicate`, undefined, { cookie: contributor })).json);
    expect(copy.title).toBe("Original (copy)");
    expect(copy.status).toBe("draft");

    const archived = publishResponseSchema.parse((await post(`${BASE}/${copy.id}/archive`, undefined, { cookie: editor })).json);
    expect(archived.item.status).toBe("archived");
    const back = publishResponseSchema.parse((await post(`${BASE}/${copy.id}/unarchive`, undefined, { cookie: editor })).json);
    expect(back.item.status).toBe("draft");

    const reorder = await post(`${BASE}/reorder`, { ids: [copy.id, item.id] }, { cookie: editor });
    expect(reorder.status).toBe(200);
    const badReorder = await post(`${BASE}/reorder`, { ids: ["00000000-0000-4000-8000-000000000000"] }, { cookie: editor });
    expect(badReorder.status).toBe(400);

    expect((await del(`${BASE}/${copy.id}`, { cookie: editor })).status).toBe(403);
    expect((await del(`${BASE}/${copy.id}`, { cookie: admin })).status).toBe(200);
    expect((await get(`${BASE}/${copy.id}`, { cookie: admin })).status).toBe(404);
  });

  it("returns 404 for an id of a different type and 400 for a non-uuid", async () => {
    const item = await createProgramme("Typed");
    expect((await get(`/v1/admin/content/event/${item.id}`, { cookie: editor })).status).toBe(404);
    expect((await get(`${BASE}/not-a-uuid`, { cookie: editor })).status).toBe(400);
    expect((await get("/v1/admin/content/unknown-type", { cookie: editor })).status).toBe(400);
  });

  it("auto-dates a statistic when it is marked verified", async () => {
    const res = await post(
      "/v1/admin/content/impact_stat",
      { title: "Students", draft: { value: 10, source: "Register", verified: true } },
      { cookie: editor },
    );
    const item = contentDetailSchema.parse(res.json);
    expect(item.draft.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(item.flags).toEqual({ verified: true });
  });
});

describe("preview", () => {
  it("serves drafts only to signed-in users", async () => {
    const item = await createProgramme("Preview me");
    expect((await get(`/v1/preview/content/programme/${item.slug}`)).status).toBe(401);
    const byId = await get(`/v1/preview/content/programme/id/${item.id}`, { cookie: contributor });
    expect(publicItemResponseSchema.parse(byId.json).item.data.title).toBe("Preview me");
    const bySlug = await get(`/v1/preview/content/programme/${item.slug}`, { cookie: contributor });
    expect(bySlug.status).toBe(200);
    const list = publicListResponseSchema.parse((await get("/v1/preview/content/programme", { cookie: editor })).json);
    expect(list.items.some((i) => i.id === item.id)).toBe(true);
  });
});
