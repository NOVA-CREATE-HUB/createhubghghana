import { env } from "../env";
import { log } from "../lib/log";

export type Revalidator = (tags: string[]) => Promise<boolean>;

const ATTEMPT_TIMEOUT_MS = 1500;
const BACKOFF_MS = [0, 300, 900];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function attempt(url: string, secret: string, tags: string[]): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-revalidate-secret": secret },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Tells web to drop cached pages for these tags. 3 attempts within ~5 s; never throws. */
export const httpRevalidator: Revalidator = async (tags) => {
  const { WEB_REVALIDATE_URL: url, REVALIDATE_SECRET: secret } = env();
  if (!url || !secret || tags.length === 0) return false;
  for (const delay of BACKOFF_MS) {
    if (delay) await sleep(delay);
    if (await attempt(url, secret, tags)) return true;
  }
  log.warn("revalidate hook failed; web will refresh within its 60 s safety window", { tags });
  return false;
};

let current: Revalidator = httpRevalidator;

export function revalidate(tags: string[]): Promise<boolean> {
  return current([...new Set(tags)]);
}

/** Tests swap in a recorder. */
export function setRevalidator(next: Revalidator): void {
  current = next;
}
