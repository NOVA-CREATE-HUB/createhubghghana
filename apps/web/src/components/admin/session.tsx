"use client";

import { ROLE_LABELS, roleCan, type Capability, type SessionUser } from "@create/contract";
import { createContext, useContext, useMemo, type ReactNode } from "react";

type SessionValue = {
  user: SessionUser;
  can: (capability: Capability) => boolean;
  roleLabel: string;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  const value = useMemo<SessionValue>(
    () => ({
      user,
      can: (capability) => user.capabilities.includes(capability) || roleCan(user.role, capability),
      roleLabel: ROLE_LABELS[user.role],
    }),
    [user],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside the CMS shell");
  return value;
}

/** Plain-language reasons shown next to disabled controls. */
export const WHY_NOT: Record<string, string> = {
  publish: "Your role (contributor) can save drafts but not publish. An editor or admin reviews and publishes.",
  viewOnly: "You have view-only access. Ask an admin if you need to make changes.",
  export: "Exporting personal data is limited to editors and admins.",
  settings: "Only admins can change site settings.",
  delete: "Only admins can delete items permanently. Archive it instead to take it off the site.",
  singleton: "Only editors and admins can change the homepage and menus.",
  submissionsUpdate: "Only editors and admins can change a submission's status or notes.",
};
