import { mediaDetailSchema, mediaListResponseSchema, mediaSchema, contentDetailSchema } from "@create/contract";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { del, get, loginAs, patch, post, recordRevalidations, resetDb, app } from "./helpers/api";
import { TEST_ORIGIN } from "./helpers/test-env";
import { programmeDraft } from "./helpers/fixtures";

let editor: string;
let contributor: string;
let viewer: string;
recordRevalidations();

beforeAll(async () => {
  await resetDb();
  editor = (await loginAs("editor")).cookie;
  contributor = (await loginAs("contributor")).cookie;
  viewer = (await loginAs("viewer")).cookie;
});

async function upload(bytes: Uint8Array, filename: string, cookie: string, fields: Record<string, string> = {}) {
  const form = new FormData();
  form.set("file", new File([bytes as Uint8Array<ArrayBuffer>], filename));
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  const res = await app.request("/v1/admin/media", { method: "POST", body: form, headers: { origin: TEST_ORIGIN, cookie } });
  return { status: res.status, json: (await res.json()) as Record<string, unknown> & { error?: { code: string; message: string; details?: { usage?: unknown[] } } } };
}

const jpegWithExif = () =>
  sharp({ create: { width: 64, height: 48, channels: 3, background: "#06b49a" } })
    .jpeg()
    .withMetadata({ exif: { IFD0: { Copyright: "secret-location-data" } } })
    .toBuffer();

describe("uploads", () => {
  it("re-encodes images to WebP, keeps dimensions and strips EXIF", async () => {
    const input = await jpegWithExif();
    expect((await sharp(input).metadata()).exif).toBeDefined();
    const res = await upload(new Uint8Array(input), "photo.png", contributor, { alt: "A teal square", folder: "tests" });
    expect(res.status).toBe(201);
    const item = mediaSchema.parse(res.json);
    expect(item).toMatchObject({ mime: "image/webp", kind: "image", width: 64, height: 48, alt: "A teal square" });

    const file = await app.request(`/v1/media/file/${item.key}`);
    expect(file.status).toBe(200);
    expect(file.headers.get("content-type")).toBe("image/webp");
    expect(file.headers.get("cache-control")).toMatch(/immutable/);
    const meta = await sharp(Buffer.from(await file.arrayBuffer())).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
  });

  it("rejects SVG, even when renamed", async () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const res = await upload(svg, "logo.png", editor);
    expect(res.status).toBe(415);
    expect(res.json.error?.message).toMatch(/SVG/);
  });

  it("rejects unknown types and oversized images", async () => {
    expect((await upload(new TextEncoder().encode("MZ just some binary data"), "x.exe", editor)).status).toBe(415);
    const big = new Uint8Array(10 * 1024 * 1024 + 10);
    big.set([0xff, 0xd8, 0xff, 0xe0]);
    const res = await upload(big, "huge.jpg", editor);
    expect(res.status).toBe(413);
  });

  it("stores PDFs as-is and supports byte ranges", async () => {
    const pdf = new TextEncoder().encode("%PDF-1.4\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n");
    const res = await upload(pdf, "report.pdf", editor);
    expect(res.status).toBe(201);
    const item = mediaSchema.parse(res.json);
    expect(item.kind).toBe("document");
    const partial = await app.request(`/v1/media/file/${item.key}`, { headers: { range: "bytes=0-3" } });
    expect(partial.status).toBe(206);
    expect(await partial.text()).toBe("%PDF");
    const bad = await app.request(`/v1/media/file/${item.key}`, { headers: { range: "bytes=999-1000" } });
    expect(bad.status).toBe(416);
  });

  it("requires upload rights", async () => {
    const res = await upload(new Uint8Array(await jpegWithExif()), "a.jpg", viewer);
    expect(res.status).toBe(403);
  });
});

describe("library", () => {
  it("lists, searches, edits metadata and blocks deleting files in use", async () => {
    const created = mediaSchema.parse((await upload(new Uint8Array(await jpegWithExif()), "hero.jpg", editor, { folder: "heroes" })).json);
    const list = mediaListResponseSchema.parse((await get("/v1/admin/media?q=hero&folder=heroes&kind=image", { cookie: viewer })).json);
    expect(list.items.map((m) => m.id)).toContain(created.id);
    expect(list.folders).toContain("heroes");

    const updated = await patch(`/v1/admin/media/${created.id}`, { alt: "Students at a robotics table", tags: ["robotics"] }, { cookie: contributor });
    expect(mediaSchema.parse(updated.json).alt).toBe("Students at a robotics table");

    const programme = contentDetailSchema.parse(
      (await post("/v1/admin/content/programme", { title: "With hero", draft: { ...programmeDraft("With hero"), heroMediaId: created.id } }, { cookie: editor })).json,
    );
    const detail = mediaDetailSchema.parse((await get(`/v1/admin/media/${created.id}`, { cookie: editor })).json);
    expect(detail.usage[0]).toMatchObject({ entity: "content", id: programme.id, adminPath: `/admin/content/programme/${programme.id}` });

    expect((await del(`/v1/admin/media/${created.id}`, { cookie: contributor })).status).toBe(403);
    const blocked = await del(`/v1/admin/media/${created.id}`, { cookie: editor });
    expect(blocked.status).toBe(409);
    expect(blocked.json.error?.code).toBe("IN_USE");

    await patch(`/v1/admin/content/programme/${programme.id}`, { expectedUpdatedAt: programme.updatedAt, draft: { ...programme.draft, heroMediaId: null } }, { cookie: editor });
    expect((await del(`/v1/admin/media/${created.id}`, { cookie: editor })).status).toBe(200);
    expect((await app.request(`/v1/media/file/${created.key}`)).status).toBe(404);
  });
});

describe("media file route", () => {
  it.each([
    "/v1/media/file/../../.env.local",
    "/v1/media/file/..%2F..%2F.env.local",
    "/v1/media/file/%2e%2e/%2e%2e/package.json",
    "/v1/media/file/2026/12/..%2F..%2F..%2Fpackage.json",
    "/v1/media/file/2026/12/not-in-database-00000000.webp",
    "/v1/media/file/%E0%A4%A",
  ])("does not serve %s", async (path) => {
    const res = await app.request(path);
    expect(res.status).toBe(404);
  });
});

describe("replace file", () => {
  it("swaps the file but keeps id, metadata and references; refuses a different kind", async () => {
    const original = mediaSchema.parse((await upload(new Uint8Array(await jpegWithExif()), "logo.jpg", editor, { alt: "Logo" })).json);
    const bigger = await sharp({ create: { width: 120, height: 90, channels: 4, background: "#1b1338" } }).png().toBuffer();
    const form = new FormData();
    form.set("file", new File([new Uint8Array(bigger)], "logo-v2.png"));
    const res = await app.request(`/v1/admin/media/${original.id}/file`, { method: "POST", body: form, headers: { origin: TEST_ORIGIN, cookie: contributor } });
    expect(res.status).toBe(200);
    const replaced = mediaSchema.parse(await res.json());
    expect(replaced).toMatchObject({ id: original.id, alt: "Logo", width: 120, height: 90, originalFilename: "logo-v2.png" });
    expect(replaced.key).not.toBe(original.key);
    expect((await app.request(`/v1/media/file/${original.key}`)).status).toBe(404);

    const pdfForm = new FormData();
    pdfForm.set("file", new File([new TextEncoder().encode("%PDF-1.4\n%%EOF\n")], "x.pdf"));
    const wrongKind = await app.request(`/v1/admin/media/${original.id}/file`, { method: "POST", body: pdfForm, headers: { origin: TEST_ORIGIN, cookie: editor } });
    expect(wrongKind.status).toBe(400);
  });
});
