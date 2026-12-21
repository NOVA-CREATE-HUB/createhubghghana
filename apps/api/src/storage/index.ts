import { env } from "../env";
import { createLocalDriver } from "./local";
import { createSupabaseDriver } from "./supabase";
import type { StorageDriver } from "./types";

let driver: StorageDriver | undefined;

/** Picked by STORAGE_DRIVER; switching to Supabase needs only env changes. */
export function storage(): StorageDriver {
  driver ??= env().STORAGE_DRIVER === "supabase" ? createSupabaseDriver() : createLocalDriver();
  return driver;
}

export function setStorage(next: StorageDriver): void {
  driver = next;
}

export { isValidKey } from "./types";
export type { StorageDriver } from "./types";
