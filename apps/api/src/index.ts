import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { closeDb } from "./db/client";
import { env } from "./env";
import { pruneExpiredSessions } from "./auth/sessions";
import { log } from "./lib/log";
import { pruneExpired } from "./services/rate-limit";

const port = env().API_PORT;
const server = serve({ fetch: createApp().fetch, port }, (info) => {
  log.info("api listening", { port: info.port, storage: env().STORAGE_DRIVER });
});

const housekeeping = setInterval(
  () => {
    Promise.all([pruneExpiredSessions(), pruneExpired()]).catch((error: unknown) =>
      log.warn("housekeeping failed", { error: String(error) }),
    );
  },
  60 * 60 * 1000,
);
housekeeping.unref();

function shutdown() {
  server.close(() => {
    void closeDb().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
