import { ROLE_CAPABILITIES, roleCan, type Capability, type SessionUser } from "@create/contract";
import type { AuthUser } from "../lib/context";
import { ApiError } from "../lib/errors";

export function can(user: Pick<AuthUser, "role">, capability: Capability): boolean {
  return roleCan(user.role, capability);
}

export function assertCan(user: Pick<AuthUser, "role">, capability: Capability): void {
  if (!can(user, capability)) throw new ApiError("FORBIDDEN", "Your role doesn't allow this");
}

export function toSessionUser(user: AuthUser): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    capabilities: [...ROLE_CAPABILITIES[user.role]],
  };
}

/** Capability names as constants, so services don't repeat string literals. */
export const CAP = {
  contentRead: "content.read",
  contentEdit: "content.edit",
  contentPublish: "content.publish",
  contentDelete: "content.delete",
  mediaRead: "media.read",
  mediaUpload: "media.upload",
  mediaDelete: "media.delete",
  editHomepage: "singleton.editHomepage",
  editNavigation: "singleton.editNavigation",
  editSettings: "singleton.editSettings",
  singletonPublish: "singleton.publish",
  submissionsRead: "submissions.read",
  submissionsUpdate: "submissions.update",
  submissionsExport: "submissions.export",
  usersManage: "users.manage",
  auditRead: "audit.read",
} as const satisfies Record<string, Capability>;
