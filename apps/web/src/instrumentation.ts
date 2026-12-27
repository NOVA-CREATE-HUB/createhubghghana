/**
 * Runs once when the Next.js server starts. On Render's free plan the website
 * and the API sleep separately; when a visitor wakes the website, ping the API
 * straight away so it is waking in parallel instead of only when the first page
 * asks it for content. Not awaited: the server must not wait for the API.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const api = (process.env.API_INTERNAL_URL ?? "http://localhost:4000").replace(/\/$/, "");
  fetch(`${api}/health`, { signal: AbortSignal.timeout(90_000) }).catch(() => {
    // The API is down or still waking; pages handle that themselves.
  });
}
