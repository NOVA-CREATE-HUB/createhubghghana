import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../env";
import { isValidKey, type StorageDriver } from "./types";

/** Resolves a key inside the storage root, refusing anything that would escape it. */
export function resolveInside(root: string, key: string): string | null {
  if (!isValidKey(key)) return null;
  const base = path.resolve(root);
  const full = path.resolve(base, key);
  return full.startsWith(base + path.sep) ? full : null;
}

export function createLocalDriver(root = env().STORAGE_DIR, publicBase = env().MEDIA_PUBLIC_BASE): StorageDriver {
  const must = (key: string) => {
    const full = resolveInside(root, key);
    if (!full) throw new Error("Invalid storage key");
    return full;
  };
  return {
    name: "local",
    async put(key, body) {
      const full = must(key);
      await mkdir(path.dirname(full), { recursive: true });
      await writeFile(full, body, { flag: "wx" });
    },
    async get(key) {
      const full = resolveInside(root, key);
      if (!full) return null;
      try {
        const file = await readFile(full);
        const body = new Uint8Array(file.buffer, file.byteOffset, file.byteLength) as Uint8Array<ArrayBuffer>;
        return { body, size: body.byteLength };
      } catch {
        return null;
      }
    },
    async delete(key) {
      await rm(must(key), { force: true });
    },
    url(key) {
      return `${publicBase.replace(/\/$/, "")}/${key}`;
    },
  };
}
