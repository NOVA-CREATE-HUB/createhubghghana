import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cookies, draftMode } from "next/headers";
import { unstable_rethrow } from "next/navigation";

/**
 * Low-level transport for the public site. Server-only: the browser never
 * sees API_INTERNAL_URL.
 *
 *  - Published reads go through a `"use cache"` function tagged with the same
 *    tags the API sends to /hooks/revalidate, plus a 60 s safety revalidate.
 *  - In draft mode (CMS preview) reads go to /v1/preview/* with the editor's
 *    cookie, uncached.
 *  - A 502/503/504 or a network error is retried once after 1.5 s (Render
 *    answers 503 while a sleeping service wakes).
 *  - During `next build` a failure waits up to 90 s for the API to wake.
 *  - If the API is still down we serve the last good response this process
 *    saw, and otherwise report "unavailable". Pages pass that flag to
 *    stopIfUnavailable() so a failed render is never cached.
 */

const API = (process.env.API_INTERNAL_URL ?? "http://localhost:4000").replace(/\/$/, "");
const TIMEOUT_MS = 6000;

export type Fetched =
  | { status: "ok"; body: unknown }
  | { status: "not_found" }
  | { status: "unavailable" };

/** Last good body per path, so a short API outage serves the previous data. */
const lastGood = new Map<string, unknown>();

class ApiUnavailable extends Error {
  constructor(path: string, detail: string) {
    super(`API unavailable for ${path}: ${detail}`);
    this.name = "ApiUnavailable";
  }
}

/** Gateway answers that usually mean "starting up", worth one more try. */
const RETRY_STATUSES = new Set([502, 503, 504]);
const RETRY_DELAY_MS = 1500;

const BUILDING = process.env.NEXT_PHASE === "phase-production-build";
const BUILD_WAIT_MS = 90_000;
let apiAwake: Promise<boolean> | undefined;

/**
 * During `next build` only: wait (once per build worker) up to 90 s for a
 * sleeping API to wake, so the build saves real content instead of notices.
 */
function waitForApiDuringBuild(): Promise<boolean> {
  apiAwake ??= (async () => {
    const until = Date.now() + BUILD_WAIT_MS;
    while (Date.now() < until) {
      try {
        const res = await fetch(`${API}/health`, { signal: AbortSignal.timeout(10_000) });
        await res.body?.cancel().catch(() => {});
        if (res.ok) return true;
      } catch {
        // Still asleep: try again shortly.
      }
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    return false;
  })();
  return apiAwake;
}

async function request(path: string, init?: RequestInit): Promise<{ status: "ok"; body: unknown } | { status: "not_found" }> {
  try {
    return await requestOnce(path, init);
  } catch (error) {
    if (BUILDING && error instanceof ApiUnavailable && (await waitForApiDuringBuild())) return requestOnce(path, init);
    throw error;
  }
}

async function requestOnce(path: string, init?: RequestInit): Promise<{ status: "ok"; body: unknown } | { status: "not_found" }> {
  let res: Response | undefined;
  let failure = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    try {
      res = await fetch(`${API}${path}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (error) {
      res = undefined;
      failure = error instanceof Error ? error.message : String(error);
      continue;
    }
    if (!RETRY_STATUSES.has(res.status)) break;
    failure = `HTTP ${res.status}`;
    await res.body?.cancel().catch(() => {});
  }
  if (!res || RETRY_STATUSES.has(res.status)) throw new ApiUnavailable(path, failure);
  if (res.status === 404) return { status: "not_found" };
  if (!res.ok) throw new ApiUnavailable(path, `HTTP ${res.status}`);
  return { status: "ok", body: await res.json() };
}

/**
 * Published data, cached. A throw here (API down) is not cached, so a stale
 * entry keeps being served while the background refresh fails.
 */
async function cachedPublic(path: string, tags: string[]): Promise<Fetched | { status: "preview" }> {
  "use cache";
  cacheTag(...tags);
  // Hooks revalidate on publish; 60 s is the safety net if a hook is missed.
  // `stale` stays at 5 min so the data can be part of the prefetched App Shell.
  cacheLife({ stale: 300, revalidate: 60, expire: 60 * 60 * 24 * 7 });
  // Draft mode is read here, inside the cache scope, so ordinary visits stay
  // prerenderable. In draft mode this scope re-runs on every request and its
  // result is never stored; the caller then fetches the drafts.
  const { isEnabled } = await draftMode();
  if (isEnabled) return { status: "preview" };
  return request(path);
}

async function preview(path: string) {
  const cookieHeader = (await cookies()).toString();
  const res = await request(path.replace(/^\/v1\/public\//, "/v1/preview/"), {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });
  return res;
}

/** Draft-mode requests only: drafts with the editor's cookie, or published data if preview is refused. */
async function previewOrPublished(path: string): Promise<Fetched> {
  try {
    return await preview(path);
  } catch (error) {
    unstable_rethrow(error);
    logUnavailable(path, error);
    return request(path);
  }
}

function logUnavailable(path: string, error: unknown) {
  console.error(`[public-api] ${error instanceof Error ? error.message : String(error)} (path ${path})`);
}

/** GET a public API path, choosing published (cached) or preview (draft) data. */
export async function apiGet(path: string, tags: string[]): Promise<Fetched> {
  try {
    const result = await cachedPublic(path, tags);
    if (result.status === "preview") return await previewOrPublished(path);
    if (result.status === "ok") lastGood.set(path, result.body);
    return result;
  } catch (error) {
    unstable_rethrow(error);
    logUnavailable(path, error);
    const stale = lastGood.get(path);
    return stale === undefined ? { status: "unavailable" } : { status: "ok", body: stale };
  }
}

/** Dev and tests fail loudly on contract drift; production logs and carries on. */
export const STRICT_PARSING = process.env.NODE_ENV !== "production";
