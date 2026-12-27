import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Loads apps/api/.env.local (if present) and derives the test database URL from it. */
export function testDatabaseUrl(): string {
  if (!process.env.DATABASE_URL && !process.env.TEST_DATABASE_URL) {
    try {
      process.loadEnvFile(path.join(root, ".env.local"));
    } catch {
      // CI provides the variables directly.
    }
  }
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("Set TEST_DATABASE_URL or DATABASE_URL for the API tests");
  const url = new URL(base);
  url.pathname = "/createhub_test";
  return url.toString();
}

export const TEST_STORAGE_DIR = path.join(root, "storage-test");
export const TEST_ORIGIN = "http://localhost:3000";
