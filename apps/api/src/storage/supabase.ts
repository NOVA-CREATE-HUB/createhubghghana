import { env } from "../env";
import { isValidKey, type StorageDriver } from "./types";

/** Supabase Storage over its REST API (no SDK). The bucket must be public for `url()` to work. */
export function createSupabaseDriver(
  baseUrl = env().SUPABASE_URL,
  serviceKey = env().SUPABASE_SERVICE_ROLE_KEY,
  bucket = env().SUPABASE_STORAGE_BUCKET,
): StorageDriver {
  if (!baseUrl || !serviceKey || !bucket) {
    throw new Error("STORAGE_DRIVER=supabase needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET");
  }
  const root = baseUrl.replace(/\/$/, "");
  const headers = { authorization: `Bearer ${serviceKey}`, apikey: serviceKey };
  const objectUrl = (key: string) => {
    if (!isValidKey(key)) throw new Error("Invalid storage key");
    return `${root}/storage/v1/object/${encodeURIComponent(bucket)}/${key}`;
  };

  return {
    name: "supabase",
    async put(key, body, contentType) {
      const res = await fetch(objectUrl(key), {
        method: "POST",
        headers: { ...headers, "content-type": contentType, "cache-control": "max-age=31536000", "x-upsert": "false" },
        body,
      });
      if (!res.ok) throw new Error(`Supabase upload failed with ${res.status}`);
    },
    async get(key) {
      if (!isValidKey(key)) return null;
      const res = await fetch(objectUrl(key), { headers });
      if (!res.ok) return null;
      const body = new Uint8Array(await res.arrayBuffer());
      return { body, size: body.byteLength };
    },
    async delete(key) {
      const res = await fetch(`${root}/storage/v1/object/${encodeURIComponent(bucket)}`, {
        method: "DELETE",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ prefixes: [key] }),
      });
      if (!res.ok) throw new Error(`Supabase delete failed with ${res.status}`);
    },
    url(key) {
      return `${root}/storage/v1/object/public/${encodeURIComponent(bucket)}/${key}`;
    },
  };
}
