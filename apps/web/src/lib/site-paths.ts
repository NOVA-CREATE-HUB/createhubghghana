/**
 * Which public addresses exist, for the sitemap and for the proxy's 404 check.
 *
 * Fixed pages are listed here. CMS items (programmes, events, news, resources,
 * reports and pages) exist when the API's sitemap lists them as published.
 */
export const STATIC_PATHS = [
  "/",
  "/about",
  "/programmes",
  "/events",
  "/impact",
  "/news",
  "/resources",
  "/get-involved",
  "/partners",
  "/contact",
  "/sample-content",
];

/** Address of the route that renders the not-found page with status 404. */
export const NOT_FOUND_PATH = "/page-not-found";

const STATIC = new Set([...STATIC_PATHS, NOT_FOUND_PATH]);
/** Shapes a CMS item can live at: /<page>, /programmes/<slug>, … (see CONTENT_ROUTES). */
const ITEM_PATH = /^\/(?:(?:programmes|events|news|resources|impact\/reports)\/)?[a-z0-9]+(?:-[a-z0-9]+)*$/;

const API = (process.env.API_INTERNAL_URL ?? "http://localhost:4000").replace(/\/$/, "");
const FRESH_MS = 60_000;
/** On a miss, fetch again if the list is older than this: the item may have just been published. */
const RECHECK_MS = 5_000;
const TIMEOUT_MS = 3_000;

let published: { paths: Set<string>; at: number } | undefined;
let inFlight: Promise<boolean> | undefined;

/** Refresh the published paths. Returns false if the API did not answer. */
function refresh(): Promise<boolean> {
  inFlight ??= (async () => {
    try {
      const res = await fetch(`${API}/v1/public/sitemap`, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
      if (!res.ok) return false;
      const body = (await res.json()) as { items?: { path?: unknown }[] };
      const paths = (body.items ?? []).map((i) => i.path).filter((p): p is string => typeof p === "string");
      published = { paths: new Set(paths), at: Date.now() };
      return true;
    } catch {
      return false;
    } finally {
      inFlight = undefined;
    }
  })();
  return inFlight;
}

/**
 * true: the address exists. false: it certainly doesn't. undefined: we can't
 * tell (the API is asleep or down), so the page should render as usual.
 */
export async function pageExists(pathname: string): Promise<boolean | undefined> {
  if (STATIC.has(pathname)) return true;
  if (!ITEM_PATH.test(pathname)) return false;
  const current = (published !== undefined && Date.now() - published.at <= FRESH_MS) || (await refresh());
  if (published?.paths.has(pathname)) return true;
  // A miss only counts against a list the API has just confirmed.
  if (!current || !published) return undefined;
  if (Date.now() - published.at <= RECHECK_MS) return false;
  if (!(await refresh())) return undefined;
  return published.paths.has(pathname);
}
