"use client";

import { PASSWORD_MIN, ROLE_LABELS, ROLES, type Role, type User } from "@create/contract";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { AuditEntry } from "@create/contract";
import { ApiClientError, dashboardApi, messageOf, usersApi } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";
import { Dialog, useConfirm } from "../dialog";
import { SelectInput, TextInput } from "../fields";
import { useSession } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, ErrorBlock, formatDateTime, LoadingBlock, PageHeader, Pagination } from "../ui";
import { Avatar, CARD, CardHeader, InfoTip, MiniSelect, Pill, relativeTime } from "./list-kit";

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
        description="Who can sign in to the CMS, and what they can do."
        actions={
          <Btn variant="primary" onClick={() => setAdding(true)}>
            Add a user
          </Btn>
        }
      />
      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!users && !error ? <LoadingBlock /> : null}
      {users ? (
        <section aria-labelledby="users-title" className={cx(CARD, "pb-3")}>
          <CardHeader id="users-title" title="Accounts" count={users.length} />
          <div aria-hidden="true" className={cx("mx-5 hidden gap-6 border-b border-[#E4E1D8] py-3 text-[14px] text-muted sm:mx-7 md:grid", USER_GRID)}>
            <span>Name</span>
            <span>Role</span>
            <span>Status</span>
            <span>Last signed in</span>
            <span />
          </div>
          <ul className="px-5 sm:px-7">
            {users.map((u) => {
              const lastAdmin = u.role === "admin" && u.isActive && activeAdmins <= 1;
              const isMe = u.id === me.id;
              return (
                <li
                  key={u.id}
                  className={cx(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 border-b border-[#EFEDE6] py-4 text-[15px] last:border-b-0 md:min-h-[72px] md:py-3",
                    USER_GRID,
                  )}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <Avatar name={u.name} muted={!u.isActive} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-[15px] font-semibold">
                        <span className="truncate">{u.name}</span>
                        {isMe ? <Pill tone="outline">You</Pill> : null}
                      </p>
                      <p className="truncate text-[14px] text-muted">{u.email}</p>
                    </div>
                  </div>
                  <div className="col-start-2 row-start-1 md:hidden">
                    <RowMenu label={`Actions for ${u.name}`}>
                      {menuItems(u, isMe, lastAdmin)}
                    </RowMenu>
                  </div>
                  <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2 pl-14 md:contents">
                    <div className="md:order-none">
                      {lastAdmin ? (
                        <span className="inline-flex items-center gap-1">
                          <Pill tone="quiet">{ROLE_LABELS[u.role]}</Pill>
                          <InfoTip label="Why can't this role change?">The CMS always keeps at least one active admin. Make someone else an admin first.</InfoTip>
                        </span>
                      ) : (
                        <MiniSelect
                          label={`Role for ${u.name}`}
                          value={u.role}
                          options={roleOptions}
                          disabled={!u.isActive}
                          className="w-40"
                          onValue={(role) => void change(u, { role: role as Role }, `${u.name} is now ${ROLE_LABELS[role as Role].toLowerCase()}`)}
                        />
                      )}
                    </div>
                    <div>
                      {u.isActive ? (
                        <Pill tone="teal" dot>
                          Active
                        </Pill>
                      ) : (
                        <Pill tone="muted">Deactivated</Pill>
                      )}
                    </div>
                    <p className="text-[14px] text-muted" title={u.lastLoginAt ? formatDateTime(u.lastLoginAt) : undefined}>
                      <span className="md:sr-only">Last signed in </span>
                      {u.lastLoginAt ? relativeTime(u.lastLoginAt) : "Never"}
                    </p>
                    <div className="hidden justify-end md:flex">
                      <RowMenu label={`Actions for ${u.name}`}>{menuItems(u, isMe, lastAdmin)}</RowMenu>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <details className={cx(CARD, "group mt-6")}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 rounded-[16px] px-5 py-5 font-display text-[18px] font-bold sm:px-7 [&::-webkit-details-marker]:hidden">
          What each role can do
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none">
            <path d="M4 6.5 8 10l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <dl className="mx-5 grid gap-x-10 gap-y-5 border-t border-[#E4E1D8] py-6 sm:mx-7 sm:grid-cols-2">
          {ROLES.map((r) => (
            <div key={r}>
              <dt className="text-[15px] font-semibold">{ROLE_LABELS[r]}</dt>
              <dd className="mt-0.5 text-[14px] leading-relaxed text-muted">{ROLE_DESCRIPTIONS[r]}</dd>
            </div>
          ))}
        </dl>
      </details>
      <AddUserDialog open={adding} onClose={() => setAdding(false)} onAdded={load} />
      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />
    </>
  );

  function menuItems(u: User, isMe: boolean, lastAdmin: boolean): MenuItem[] {
    const items: MenuItem[] = [{ label: "Reset password", onSelect: () => setResetting(u) }];
    if (u.isActive) {
      items.push({
        label: "Deactivate",
        onSelect: () => void deactivate(u),
        disabled: lastAdmin || isMe,
        note: deactivateNote(isMe, lastAdmin),
      });
    } else {
      items.push({ label: "Reactivate", onSelect: () => void change(u, { isActive: true }, `Reactivated ${u.name}`) });
    }
    if (!isMe && !lastAdmin) items.push({ label: "Remove", onSelect: () => void remove(u), danger: true });
    return items;
  }
}

function deactivateNote(isMe: boolean, lastAdmin: boolean): string | undefined {
  if (isMe) return "You can't deactivate yourself.";
  if (lastAdmin) return "Make someone else an admin first.";
  return undefined;
}

const USER_GRID = "md:grid-cols-[minmax(0,1fr)_11rem_8.5rem_9.5rem_2.75rem]";

type MenuItem = { label: string; onSelect: () => void; disabled?: boolean; danger?: boolean; note?: string };

/** A "more actions" disclosure: Escape or a click outside closes it and returns focus to the trigger. */
function RowMenu({ label, children, className }: { label: string; children: MenuItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className={cx("relative", className)}>
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className={cx(
          "flex size-10 items-center justify-center rounded-full text-muted hover:bg-[#F1EFE8] hover:text-night",
          open ? "bg-[#F1EFE8] text-night" : "",
        )}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
          <circle cx="3.5" cy="8" r="1.3" fill="currentColor" />
          <circle cx="8" cy="8" r="1.3" fill="currentColor" />
          <circle cx="12.5" cy="8" r="1.3" fill="currentColor" />
        </svg>
      </button>
      {open ? (
        <ul
          id={listId}
          className="absolute top-full right-0 z-30 mt-2 w-64 rounded-[12px] border border-[#E4E1D8] bg-surface p-1.5 shadow-float"
        >
          {children.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className={cx(
                  "flex w-full flex-col items-start rounded-[8px] px-3 py-2.5 text-left text-[15px] font-medium hover:bg-[#F6F5F0] focus-visible:outline-offset-[-2px]",
                  "disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-transparent",
                  item.danger ? "text-danger" : "text-night",
                )}
              >
                {item.label}
                {item.note ? <span className="text-[13px] font-normal text-muted">{item.note}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function AddUserDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Add a user" description="They sign in with this email and password, then change the password.">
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
          help={`At least ${PASSWORD_MIN} characters. Copy it before you save.`}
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
        <TextInput label="New password" value={password} onValue={setPassword} error={error} autoComplete="new-password" spellCheck={false} help="Copy it and send it securely. They're signed out everywhere." />
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="primary" loading={busy}>
            Reset password
          </Btn>
        </div>
      </form>
  );
}

const AUDIT_PAGE_SIZE = 50;

export function ActivityScreen() {
  const { can } = useSession();
  if (!can("audit.read")) return <ErrorBlock message="The activity log is available to editors and admins." />;
  return <ActivityLog />;
}

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(today) - start(date)) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

function ActivityLog() {
  const [page, setPage] = useState(1);
  const fetchPage = useCallback(() => dashboardApi.audit({ page, pageSize: AUDIT_PAGE_SIZE }), [page]);
  const { data, error, reload: load } = useResource<{ items: AuditEntry[]; total: number }>(fetchPage);

  const days: { label: string; items: AuditEntry[] }[] = [];
  for (const entry of data?.items ?? []) {
    const label = dayLabel(entry.at);
    const last = days[days.length - 1];
    if (last && last.label === label) last.items.push(entry);
    else days.push({ label, items: [entry] });
  }

  return (
    <>
      <PageHeader title="Activity log" description="Every change made in the CMS, newest first." />
      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!data && !error ? <LoadingBlock /> : null}
      {data && data.items.length === 0 ? <p className="py-10 text-[15px] text-muted">Nothing has changed yet.</p> : null}
      {days.length ? (
        <div className={cx(CARD, "pb-3")}>
          <CardHeader title="Recent changes" />
          {days.map((day, i) => (
            <section key={`${day.label}-${i}`} aria-labelledby={`day-${i}`} className="px-5 sm:px-7">
              <h3 id={`day-${i}`} className={cx("border-b border-[#E4E1D8] pb-3 font-body text-[14px] font-semibold text-muted", i === 0 ? "pt-1" : "pt-6")}>
                {day.label}
              </h3>
              <ol>
                {day.items.map((e) => (
                  <li
                    key={e.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1.5 border-b border-[#EFEDE6] py-4 text-[15px] last:border-b-0 md:min-h-[68px] md:grid-cols-[15rem_minmax(0,1fr)_4.5rem] md:py-3"
                  >
                    <span className="flex min-w-0 items-center gap-4 font-semibold">
                      <Avatar name={e.actor?.name ?? "System"} muted={!e.actor} />
                      <span className="truncate">{e.actor?.name ?? "System"}</span>
                    </span>
                    <time
                      dateTime={e.at}
                      title={formatDateTime(e.at)}
                      className="text-right text-[14px] text-muted tabular-nums md:order-3 md:text-[15px]"
                    >
                      {new Date(e.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                    </time>
                    <span className="col-span-2 min-w-0 pl-14 md:order-2 md:col-span-1 md:pl-0">{e.summary}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      ) : null}
      {data ? <Pagination page={page} pageSize={AUDIT_PAGE_SIZE} total={data.total} onPage={setPage} /> : null}
    </>
  );
}
