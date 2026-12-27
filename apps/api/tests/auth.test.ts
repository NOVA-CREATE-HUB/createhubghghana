import { meResponseSchema } from "@create/contract";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "../src/db/client";
import { sessions } from "../src/db/schema";
import { LOGIN_FAILED } from "../src/services/auth";
import { createUser, get, loginAs, PASSWORD, post, resetDb, sessionCookie, testIp } from "./helpers/api";

const LOGIN = "/v1/auth/login";
const ME = "/v1/auth/me";
const NEW_PASSWORD = "another long password";
const WRONG = "wrong password";

beforeAll(resetDb);

describe("login", () => {
  it("signs in with an httpOnly, SameSite=Lax session cookie and stores only the token hash", async () => {
    const user = await createUser("editor");
    const res = await post(LOGIN, { email: user.email.toUpperCase(), password: PASSWORD }, { ip: testIp(101) });
    expect(res.status).toBe(200);
    expect(meResponseSchema.parse(res.json).user.role).toBe("editor");
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie).toMatch(/Path=\//);
    const token = sessionCookie(res).split("=")[1];
    const rows = await db().select().from(sessions).where(eq(sessions.userId, user.id));
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).not.toBe(token);
    expect(rows[0].tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("gives the same generic error for a wrong password, an unknown email and a deactivated account", async () => {
    const user = await createUser("editor");
    const inactive = await createUser("admin", { isActive: false });
    const wrong = await post(LOGIN, { email: user.email, password: WRONG }, { ip: testIp(102) });
    const unknown = await post(LOGIN, { email: "nobody@test.example", password: PASSWORD }, { ip: testIp(102) });
    const disabled = await post(LOGIN, { email: inactive.email, password: PASSWORD }, { ip: testIp(102) });
    for (const res of [wrong, unknown, disabled]) {
      expect(res.status).toBe(401);
      expect(res.json.error?.message).toBe(LOGIN_FAILED);
    }
  });

  it("locks an email after 5 attempts, even with the right password", async () => {
    const user = await createUser("editor");
    for (let i = 0; i < 5; i++) {
      const res = await post(LOGIN, { email: user.email, password: WRONG }, { ip: `198.51.100.${10 + i}` });
      expect(res.status).toBe(401);
    }
    const blocked = await post(LOGIN, { email: user.email, password: PASSWORD }, { ip: testIp(130) });
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toMatch(/^\d+$/);
  });

  it("limits attempts per IP across many emails", async () => {
    let last = 0;
    for (let i = 0; i < 31; i++) {
      last = (await post(LOGIN, { email: `x${i}@test.example`, password: "x" }, { ip: testIp(399) })).status;
    }
    expect(last).toBe(429);
  });

  it("returns 400 (not 500) for malformed bodies", async () => {
    const res = await post(LOGIN, { email: 42 }, { ip: testIp(140) });
    expect(res.status).toBe(400);
    expect(res.json.error?.code).toBe("VALIDATION");
    const broken = await post(LOGIN, undefined, { raw: "{not json", headers: { "content-type": "application/json" }, ip: testIp(141) });
    expect(broken.status).toBe(400);
  });
});

describe("session", () => {
  it("returns 401 from /me without a session or with a forged cookie", async () => {
    expect((await get(ME)).status).toBe(401);
    expect((await get(ME, { cookie: "chg_session=forged" })).status).toBe(401);
  });

  it("revokes the session on logout", async () => {
    const { cookie } = await loginAs("viewer");
    expect((await get(ME, { cookie })).status).toBe(200);
    const out = await post("/v1/auth/logout", undefined, { cookie });
    expect(out.status).toBe(200);
    expect(out.headers.get("set-cookie")).toMatch(/chg_session=;/);
    expect((await get(ME, { cookie })).status).toBe(401);
  });

  it("changes the password, then signs out every session", async () => {
    const { user, cookie } = await loginAs("contributor");
    const wrong = await post("/v1/auth/password", { currentPassword: "bad", newPassword: NEW_PASSWORD }, { cookie });
    expect(wrong.status).toBe(400);
    expect(wrong.json.error?.fields?.currentPassword).toBeTruthy();
    const ok = await post("/v1/auth/password", { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }, { cookie });
    expect(ok.status).toBe(200);
    expect((await get(ME, { cookie })).status).toBe(401);
    const relogin = await post(LOGIN, { email: user.email, password: NEW_PASSWORD }, { ip: testIp(150) });
    expect(relogin.status).toBe(200);
  });
});

describe("CSRF guard", () => {
  it("rejects mutations without an allowed Origin", async () => {
    const user = await createUser("admin");
    const none = await post(LOGIN, { email: user.email, password: PASSWORD }, { origin: null });
    expect(none.status).toBe(403);
    const evil = await post(LOGIN, { email: user.email, password: PASSWORD }, { origin: "https://evil.example" });
    expect(evil.status).toBe(403);
  });

  it("rejects non-JSON bodies with 415", async () => {
    const res = await post("/v1/auth/logout", undefined, {
      raw: "a=b",
      headers: { "content-type": "application/x-www-form-urlencoded" },
    });
    expect(res.status).toBe(415);
  });
});
