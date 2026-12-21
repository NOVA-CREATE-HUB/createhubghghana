import type { Capability, Role } from "@create/contract";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  sessionId: string;
}

/** Per-request values set by middleware. */
export interface AppVariables {
  user: AuthUser | null;
  ip: string;
  ipHash: string;
  userAgent: string;
}

export type AppEnv = { Variables: AppVariables };

/** What services need to know about who is acting; keeps them independent of Hono. */
export interface Actor {
  user: AuthUser;
  ipHash: string;
}

export type { Capability };
