import { env } from "../env";

type Fields = Record<string, unknown>;

/** One-line JSON logs. Never pass secrets, tokens or form payloads in `fields`. */
export const log = {
  info(message: string, fields: Fields = {}) {
    if (env().LOG_LEVEL === "silent") return;
    console.log(JSON.stringify({ level: "info", at: new Date().toISOString(), message, ...fields }));
  },
  warn(message: string, fields: Fields = {}) {
    if (env().LOG_LEVEL === "silent") return;
    console.warn(JSON.stringify({ level: "warn", at: new Date().toISOString(), message, ...fields }));
  },
  error(message: string, fields: Fields = {}) {
    console.error(JSON.stringify({ level: "error", at: new Date().toISOString(), message, ...fields }));
  },
};
