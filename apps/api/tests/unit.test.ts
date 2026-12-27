import {
  emptyDraft,
  isSafeHref,
  markdownToRichText,
  normaliseGhanaPhone,
  richTextToMarkdown,
  richTextToPlain,
  slugify,
  studentApplicationFormSchema,
} from "@create/contract";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { canonicalJson } from "../src/lib/canonical";
import { log } from "../src/lib/log";
import { collectRefs } from "../src/services/refs";
import { csvCell, toCsv } from "../src/services/csv";
import { sniff } from "../src/services/media-processing";
import { hit, peek, pruneExpired, reset } from "../src/services/rate-limit";
import { httpRevalidator } from "../src/services/revalidate";
import { createSupabaseDriver } from "../src/storage/supabase";
import { resolveInside } from "../src/storage/local";
import { parseRange } from "../src/routes/media-files";
import { app, get, resetDb } from "./helpers/api";

const WEBP = "image/webp";

beforeAll(resetDb);

describe("contract helpers", () => {
  it("round-trips markdown-lite and never produces unsafe links", () => {
    const md = "## Heading\n\nSome **bold**, *italic* and [a link](https://example.org).\n\n- one\n- two\n\n1. first\n2. second\n\n> quoted\n\n### Small";
    const rt = markdownToRichText(md);
    expect(rt.map((b) => b.type)).toEqual(["heading", "paragraph", "list", "list", "quote", "heading"]);
    expect(richTextToMarkdown(rt)).toBe(md);
    expect(richTextToPlain(rt)).toContain("Some bold, italic and a link.");
    const unsafe = markdownToRichText("[click](javascript:alert(1)) and [x](//evil.example)");
    expect(JSON.stringify(unsafe)).not.toContain("javascript");
    expect(JSON.stringify(unsafe)).not.toContain("evil");
    expect(markdownToRichText("# Top\n\nunclosed **bold and *star")).toHaveLength(2);
  });

  it("validates hrefs, phones and slugs", () => {
    expect(["/about", "#top", "https://x.org", "mailto:a@b.org", "tel:+233 24 000"].every(isSafeHref)).toBe(true);
    expect(["javascript:alert(1)", "//evil.example", "http://plain.example", "/\\evil"].some(isSafeHref)).toBe(false);
    expect(normaliseGhanaPhone("024 123 4567")).toBe("+233241234567");
    expect(normaliseGhanaPhone("+233 (24) 123-4567")).toBe("+233241234567");
    expect(normaliseGhanaPhone("12345")).toBeNull();
    expect(slugify("  Ghana Investment Tour & Café!  ")).toBe("ghana-investment-tour-and-cafe");
    expect(slugify("---")).toBe("");
    expect(emptyDraft("programme", "X").title).toBe("X");
  });

  it("reports guardian and contact errors on the first submit, even when other fields fail", () => {
    const result = studentApplicationFormSchema.safeParse({ ageGroup: "under_18", consent: true });
    const paths = result.error?.issues.map((i) => i.path.join(".")) ?? [];
    expect(paths).toEqual(expect.arrayContaining(["fullName", "guardianName", "guardianPhone", "guardianConsent", "email"]));
    const badPhone = studentApplicationFormSchema.safeParse({ ageGroup: "under_18", guardianPhone: "not a phone" });
    expect(badPhone.error?.issues.filter((i) => i.path[0] === "guardianName")).toEqual([]);
  });
});

describe("server helpers", () => {
  it("compares JSON regardless of key order", () => {
    expect(canonicalJson({ b: 1, a: { d: [1, { y: 1, x: 2 }], c: 2 } })).toBe(canonicalJson({ a: { c: 2, d: [1, { x: 2, y: 1 }] }, b: 1 }));
  });

  it("finds media and content refs by naming convention", () => {
    const payload = { heroMediaId: "m1", galleryMediaIds: ["m2"], programmeId: "c1", sections: [{ id: "s1", statIds: ["c2"], imageMediaId: null }] };
    expect(collectRefs(payload, "media").map((r) => r.path)).toEqual(["heroMediaId", "galleryMediaIds.0"]);
    expect(collectRefs(payload, "content").map((r) => r.id)).toEqual(["c1", "c2"]);
  });

  it("escapes CSV cells", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell(["a", "b"])).toBe("a; b");
    expect(csvCell({ a: 1 })).toBe('"{""a"":1}"');
    expect(csvCell("-1+1")).toBe("'-1+1");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvCell("\tcmd")).toBe("'\tcmd");
    expect(toCsv(["h"], [["v"]])).toBe("﻿h\r\nv\r\n");
  });

  it("sniffs file types from bytes", () => {
    const bytes = (s: string) => new Uint8Array(Buffer.from(s.padEnd(64, "\0"), "latin1"));
    expect(sniff(bytes("\0\0\0\x18ftypavif"))?.mime).toBe("image/avif");
    expect(sniff(bytes("\0\0\0\x18ftypisom"))?.mime).toBe("video/mp4");
    expect(sniff(bytes("\0\0\0\x18ftypheic"))).toBeNull();
    expect(sniff(bytes("\x1aE\xdf\xa3....webm"))?.mime).toBe("video/webm");
    expect(sniff(bytes("\x1aE\xdf\xa3....matroska"))).toBeNull();
    expect(sniff(bytes("RIFF\0\0\0\0WEBPVP8 "))?.mime).toBe(WEBP);
    expect(sniff(new Uint8Array(4))).toBeNull();
  });

  it("parses byte ranges", () => {
    expect(parseRange(undefined, 10)).toBeNull();
    expect(parseRange("bytes=-4", 10)).toEqual({ start: 6, end: 9 });
    expect(parseRange("bytes=5-", 10)).toEqual({ start: 5, end: 9 });
    expect(parseRange("bytes=-", 10)).toBe("invalid");
    expect(parseRange("items=1-2", 10)).toBe("invalid");
  });

  it("keeps storage keys inside the root", () => {
    const ROOT = "/srv/storage";
    expect(resolveInside(ROOT, "2026/12/abcdefgh12.webp")).toBe(`${ROOT}/2026/12/abcdefgh12.webp`);
    expect(resolveInside(ROOT, "../etc/passwd")).toBeNull();
    expect(resolveInside(ROOT, "/etc/passwd")).toBeNull();
  });

  it("logs as JSON lines", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    log.error("boom", { a: 1 });
    expect(JSON.parse(String(spy.mock.calls[0][0]))).toMatchObject({ level: "error", message: "boom", a: 1 });
    log.info("quiet");
    log.warn("quiet");
    spy.mockRestore();
  });
});

describe("rate limit store", () => {
  it("counts, peeks, resets and prunes", async () => {
    await hit({ key: "unit:a", limit: 2, windowSeconds: 60 });
    const second = await hit({ key: "unit:a", limit: 2, windowSeconds: 60 });
    expect(second).toMatchObject({ allowed: true, count: 2 });
    expect((await hit({ key: "unit:a", limit: 2, windowSeconds: 60 })).allowed).toBe(false);
    expect((await peek("unit:a")).count).toBe(3);
    await reset("unit:a");
    expect((await peek("unit:a")).count).toBe(0);
    await pruneExpired();
  });
});

describe("revalidate hook", () => {
  let server: Server;
  let url = "";
  const received: { secret?: string; body: string }[] = [];
  let failuresLeft = 1;

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (c: Buffer) => (body += c.toString()));
      req.on("end", () => {
        received.push({ secret: req.headers["x-revalidate-secret"] as string, body });
        res.statusCode = failuresLeft-- > 0 ? 500 : 200;
        res.end();
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/hooks/revalidate`;
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  it("posts tags with the secret and retries after a failure", async () => {
    const { env } = await import("../src/env");
    const config = env();
    Object.assign(config, { WEB_REVALIDATE_URL: url, REVALIDATE_SECRET: "s3cret" });
    try {
      expect(await httpRevalidator(["programme", "programme:x"])).toBe(true);
      expect(received).toHaveLength(2);
      expect(received[1]).toEqual({ secret: "s3cret", body: '{"tags":["programme","programme:x"]}' });
      Object.assign(config, { WEB_REVALIDATE_URL: "http://127.0.0.1:1/nowhere" });
      expect(await httpRevalidator(["x"])).toBe(false);
    } finally {
      Object.assign(config, { WEB_REVALIDATE_URL: "", REVALIDATE_SECRET: "" });
    }
    expect(await httpRevalidator(["x"])).toBe(false);
  });
});

describe("supabase storage driver", () => {
  it("talks to the Storage REST API", async () => {
    const calls: { url: string; method: string }[] = [];
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      calls.push({ url: String(input), method: init?.method ?? "GET" });
      return new Response(init?.method ? "" : "bytes", { status: 200 });
    });
    try {
      const driver = createSupabaseDriver("https://proj.supabase.co/", "service", "media");
      const key = "2026/12/abcdef0123456789.webp";
      await driver.put(key, new Uint8Array([1]), WEBP);
      expect((await driver.get(key))?.size).toBe(5);
      expect(await driver.get("../bad")).toBeNull();
      await driver.delete(key);
      expect(driver.url(key)).toBe(`https://proj.supabase.co/storage/v1/object/public/media/${key}`);
      expect(calls.map((c) => c.method)).toEqual(["POST", "GET", "DELETE"]);
      fetchMock.mockResolvedValue(new Response("", { status: 500 }));
      await expect(driver.put(key, new Uint8Array([1]), WEBP)).rejects.toThrow(/upload failed/);
    } finally {
      fetchMock.mockRestore();
    }
    expect(() => createSupabaseDriver("", "", "")).toThrow(/SUPABASE_URL/);
  });
});

describe("app shell", () => {
  it("serves health, the OpenAPI spec and docs, with security headers", async () => {
    const health = await get("/health");
    expect(health.json).toMatchObject({ status: "ok", db: true });
    expect(health.headers.get("x-content-type-options")).toBe("nosniff");
    expect(health.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(health.headers.get("cache-control")).toBe("no-store");

    const spec = await get("/openapi.json");
    const paths = Object.keys((spec.json as { paths: Record<string, unknown> }).paths);
    expect(paths).toEqual(expect.arrayContaining(["/v1/admin/content/{type}/{id}", "/v1/forms/{type}", "/v1/auth/login"]));

    const docs = await app.request("/docs");
    expect(docs.status).toBe(200);
    expect(docs.headers.get("content-security-policy")).toBeNull();
  });

  it("answers unknown routes with the JSON error shape", async () => {
    const res = await get("/v1/nope");
    expect(res.status).toBe(404);
    expect(res.json.error?.code).toBe("NOT_FOUND");
  });
});
