import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

let sqlClient: postgres.Sql | undefined;
let dbInstance: Db | undefined;

export function db(): Db {
  if (!dbInstance) {
    sqlClient = postgres(env().DATABASE_URL, {
      max: env().NODE_ENV === "test" ? 5 : 10,
      idle_timeout: 30,
      onnotice: () => {},
    });
    dbInstance = drizzle(sqlClient, { schema });
  }
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  await sqlClient?.end({ timeout: 5 });
  sqlClient = undefined;
  dbInstance = undefined;
}

export { schema };
