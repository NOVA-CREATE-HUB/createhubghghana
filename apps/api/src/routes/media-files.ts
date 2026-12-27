import { Hono } from "hono";
import type { AppEnv } from "../lib/context";
import { ApiError } from "../lib/errors";
import { findByKey } from "../services/media";
import { isValidKey, storage } from "../storage";

const PREFIX = "/v1/media/file/";
const notFound = () => new ApiError("NOT_FOUND", "File not found");

interface ByteRange {
  start: number;
  end: number;
}

/** Single `bytes=a-b` range, needed for video seeking (Safari won't play MP4 without it). */
export function parseRange(header: string | undefined, size: number): ByteRange | null | "invalid" {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return "invalid";
  let start: number;
  let end: number;
  if (match[1] === "") {
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  return start > end || start >= size ? "invalid" : { start, end };
}

/**
 * Serves local-driver files. Only keys that exist in the media table are served,
 * and keys must match our generated pattern, so `..`, encoded slashes and
 * absolute paths never reach the filesystem.
 */
export const mediaFileRoutes = new Hono<AppEnv>();

mediaFileRoutes.get(`${PREFIX}*`, async (c) => {
  let key: string;
  try {
    key = decodeURIComponent(c.req.path.slice(PREFIX.length));
  } catch {
    throw notFound();
  }
  if (!isValidKey(key)) throw notFound();
  const row = await findByKey(key);
  if (!row) throw notFound();
  if (storage().name === "supabase") return c.redirect(storage().url(key), 302);

  const object = await storage().get(key);
  if (!object) throw notFound();

  const headers: Record<string, string> = {
    "Content-Type": row.mime,
    "Cache-Control": "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "Content-Disposition": `inline; filename="${row.originalFilename.replace(/"/g, "") || key.split("/").pop()}"`,
  };
  const range = parseRange(c.req.header("range"), object.size);
  if (range === "invalid") {
    return c.body(null, 416, { ...headers, "Content-Range": `bytes */${object.size}` });
  }
  if (range) {
    const chunk = object.body.subarray(range.start, range.end + 1);
    return c.body(chunk, 206, {
      ...headers,
      "Content-Range": `bytes ${range.start}-${range.end}/${object.size}`,
      "Content-Length": String(chunk.byteLength),
    });
  }
  return c.body(object.body, 200, { ...headers, "Content-Length": String(object.size) });
});
