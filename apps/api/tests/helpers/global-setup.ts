import { rm } from "node:fs/promises";
import postgres from "postgres";
import { runMigrations } from "../../src/db/migrate";
import { TEST_STORAGE_DIR, testDatabaseUrl } from "./test-env";

/** Creates `createhub_test` if needed and migrates it. Never touches the dev database. */
export default async function setup() {
  const url = new URL(testDatabaseUrl());
  const dbName = url.pathname.slice(1);
  if (!/^[a-z0-9_]+$/.test(dbName) || !dbName.endsWith("_test")) {
    throw new Error("Refusing to run tests against a database whose name doesn't end in _test");
  }
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const sql = postgres(admin.toString(), { max: 1, onnotice: () => {} });
  try {
    const exists = await sql`SELECT 1 FROM pg_database WHERE datname = ${dbName}`;
    if (exists.length === 0) await sql.unsafe(`CREATE DATABASE "${dbName}"`);
  } finally {
    await sql.end();
  }
  await runMigrations(url.toString());
  return async () => {
    await rm(TEST_STORAGE_DIR, { recursive: true, force: true });
  };
}
