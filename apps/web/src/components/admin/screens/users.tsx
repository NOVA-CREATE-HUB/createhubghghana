"use client";

import { PASSWORD_MIN, ROLE_LABELS, ROLES, type Role, type User } from "@create/contract";
import { useCallback, useState, type FormEvent } from "react";
import { ApiClientError, messageOf, usersApi } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";
import { Dialog, useConfirm } from "../dialog";
import { SelectInput, TextInput } from "../fields";
import { useSession } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, Chip, ErrorBlock, formatWhen, LoadingBlock, PageHeader, Panel } from "../ui";

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Everything, including users, roles and site settings.",
  editor: "Creates, edits and publishes all content, manages media, edits the homepage and menus, and exports form submissions.",
  contributor: "Writes and edits drafts and uploads media. Can't publish, change settings or export submissions.",
  viewer: "Can look at everything in the CMS, including the forms inbox, but can't change anything or export.",
};

const roleOptions = ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }));

/** A random, readable starting password the admin passes on securely. */
function suggestPassword(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function UsersScreen() {
  const { can } = useSession();
  if (!can("users.manage")) return <ErrorBlock message="Only admins can manage users and roles." />;
  return <UsersManager />;
}

function UsersManager() {
  const { user: me } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const fetchUsers = useCallback(() => usersApi.list().then((r) => r.items), []);
  const { data: users, error, reload: load, setData: setUsers } = useResource<User[]>(fetchUsers);
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);

  const activeAdmins = (users ?? []).filter((u) => u.role === "admin" && u.isActive).length;

  const change = async (target: User, body: { role?: Role; isActive?: boolean }, done: string) => {
    try {
      const updated = await usersApi.update(target.id, body);
      setUsers((all) => all?.map((u) => (u.id === updated.id ? updated : u)) ?? null);
      toast.success(done);
    } catch (e) {
      toast.error(messageOf(e));
      load();
    }
  };

  const deactivate = async (target: User) => {
    const ok = await confirm({
      title: `Deactivate ${target.name}?`,
      body: "They are signed out straight away and can't sign in again until you reactivate them. Their content stays.",
      confirmLabel: `Deactivate ${target.name}`,
      danger: true,
    });
    if (ok) await change(target, { isActive: false }, `Deactivated ${target.name}`);
  };

  const remove = async (target: User) => {
    const ok = await confirm({
      title: `Remove ${target.name}?`,
      body: "Their account is deleted. Content they wrote stays. To keep the account for later, deactivate it instead.",
      confirmLabel: `Remove ${target.name}`,
      danger: true,
    });
    if (!ok) return;
    try {
      await usersApi.remove(target.id);
      toast.success(`Removed ${target.name}`);
      load();
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Users and roles"
        description="Who can sign in to the CMS, and what each person can do."
        actions={
          <Btn variant="primary" onClick={() => setAdding(true)}>
            Add a user
          </Btn>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          {error ? <ErrorBlock message={error} onRetry={load} /> : null}
          {!users && !error ? <LoadingBlock /> : null}
          {users ? (
            <ul className="flex flex-col border border-line bg-surface">
              {users.map((u) => {
                const lastAdmin = u.role === "admin" && u.isActive && activeAdmins <= 1;
                const isMe = u.id === me.id;
                return (
                  <li key={u.id} className={cx("flex flex-col gap-3 border-b border-line px-4 py-4 last:border-b-0 md:flex-row md:items-center", u.isActive ? "" : "bg-paper")}>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {u.name}
                        {isMe ? <Chip>You</Chip> : null}
                        {u.isActive ? null : <Chip tone="warn">Deactivated</Chip>}
                      </p>
                      <p className="truncate text-step--1 text-muted">{u.email}</p>
                      <p className="text-step--1 text-muted">
                        {u.lastLoginAt ? `Last signed in ${formatWhen(u.lastLoginAt)}` : "Hasn't signed in yet"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <SelectInput
                        label={<span className="text-step--1">Role</span>}
                        className="w-40"
                        value={u.role}
                        options={roleOptions}
                        disabled={lastAdmin || !u.isActive}
                        help={lastAdmin ? "The last admin can't be changed." : undefined}
                        onValue={(role) => void change(u, { role: role as Role }, `${u.name} is now ${ROLE_LABELS[role as Role].toLowerCase()}`)}
                      />
                      {u.isActive ? (
                        <Btn size="sm" variant="danger" onClick={() => void deactivate(u)} disabled={lastAdmin || isMe} title={lastAdmin ? "Make someone else an admin first." : undefined}>
                          Deactivate
                        </Btn>
                      ) : (
                        <Btn size="sm" onClick={() => void change(u, { isActive: true }, `Reactivated ${u.name}`)}>
                          Reactivate
                        </Btn>
                      )}
                      <Btn size="sm" onClick={() => setResetting(u)}>
                        Reset password
                      </Btn>
                      {isMe || lastAdmin ? null : (
                        <Btn size="sm" variant="quiet" onClick={() => void remove(u)}>
                          Remove
                        </Btn>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {activeAdmins === 1 ? (
            <p className="mt-3 text-step--1 text-muted">There is one active admin. The CMS always keeps at least one, so that admin can&apos;t be demoted or deactivated.</p>
          ) : null}
        </div>
        <Panel title="What each role can do">
          <dl className="flex flex-col gap-3">
            {ROLES.map((r) => (
              <div key={r}>
                <dt className="font-semibold">{ROLE_LABELS[r]}</dt>
                <dd className="text-step--1 text-muted">{ROLE_DESCRIPTIONS[r]}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
      <AddUserDialog open={adding} onClose={() => setAdding(false)} onAdded={load} />
      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />
    </>
  );
}

function AddUserDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Add a user" description="They sign in with this email and the starting password. Ask them to change it straight away.">
      <AddUserForm onClose={onClose} onAdded={onAdded} />
    </Dialog>
  );
}

function AddUserForm({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState(() => ({ name: "", email: "", role: "contributor" as Role, password: suggestPassword() }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await usersApi.create(form);
      toast.success(`Added ${form.name}. Send them their password securely.`);
      onAdded();
      onClose();
    } catch (e) {
      if (e instanceof ApiClientError) setErrors(e.fields);
      toast.error(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextInput label="Full name" value={form.name} onValue={(name) => setForm((f) => ({ ...f, name }))} max={120} error={errors.name} required autoFocus />
        <TextInput label="Email address" type="email" autoComplete="off" value={form.email} onValue={(email) => setForm((f) => ({ ...f, email }))} error={errors.email} required />
        <SelectInput
          label="Role"
          value={form.role}
          onValue={(role) => setForm((f) => ({ ...f, role: role as Role }))}
          options={roleOptions}
          help={ROLE_DESCRIPTIONS[form.role]}
          error={errors.role}
        />
        <TextInput
          label="Starting password"
          help={`At least ${PASSWORD_MIN} characters. We've suggested a strong one; copy it before you save.`}
          value={form.password}
          onValue={(password) => setForm((f) => ({ ...f, password }))}
          error={errors.password}
          autoComplete="new-password"
          spellCheck={false}
        />
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="primary" loading={busy}>
            Add user
          </Btn>
        </div>
      </form>
  );
}

function ResetPasswordDialog({ user, onClose }: { user: User | null; onClose: () => void }) {
  return (
    <Dialog open={user !== null} onClose={onClose} title={`Reset password for ${user?.name ?? ""}`} size="sm">
      {user ? <ResetPasswordForm key={user.id} user={user} onClose={onClose} /> : null}
    </Dialog>
  );
}

function ResetPasswordForm({ user, onClose }: { user: User; onClose: () => void }) {
  const toast = useToast();
  const [password, setPassword] = useState(suggestPassword);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < PASSWORD_MIN) {
      setError(`Use at least ${PASSWORD_MIN} characters`);
      return;
    }
    setBusy(true);
    try {
      await usersApi.update(user.id, { password });
      toast.success(`Password reset for ${user.name}. They've been signed out everywhere.`);
      onClose();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextInput label="New password" value={password} onValue={setPassword} error={error} autoComplete="new-password" spellCheck={false} help="Copy it and send it to them securely. They are signed out of all devices." />
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="primary" loading={busy}>
            Reset password
          </Btn>
        </div>
      </form>
  );
}
