/** Web liveness, plus whether the API behind it answers. Used by compose and deploy checks. */
const API = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

export async function GET() {
  const api = await fetch(`${API}/health`, { cache: "no-store", signal: AbortSignal.timeout(3000) })
    .then((r) => r.ok)
    .catch(() => false);
  return Response.json({ web: "ok", api: api ? "ok" : "unreachable" }, { status: api ? 200 : 503 });
}
