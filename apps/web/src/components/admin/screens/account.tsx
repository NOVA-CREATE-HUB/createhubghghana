"use client";

import { PASSWORD_MIN } from "@create/contract";
import { useCallback, useState, type FormEvent } from "react";
import { ApiClientError, authApi, dashboardApi, hardNavigate, messageOf } from "@/lib/api-client";
import type { AuditEntry } from "@create/contract";
import { TextInput } from "../fields";
import { useSession } from "../session";
import { Btn, ErrorBlock, formatDateTime, LoadingBlock, PageHeader, Pagination, Panel } from "../ui";
import { useResource } from "../use-resource";
import { ROLE_DESCRIPTIONS } from "./users";

export function AccountScreen() {
  const { user, roleLabel } = useSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problems: Record<string, string> = {};
    if (!current) problems.currentPassword = "Enter your current password";
    if (next.length < PASSWORD_MIN) problems.newPassword = `Use at least ${PASSWORD_MIN} characters`;
    if (next !== repeat) problems.repeat = "The two new passwords don't match";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      await authApi.changePassword(current, next);
      hardNavigate("/admin/login?passwordChanged=1");
    } catch (e) {
      if (e instanceof ApiClientError && Object.keys(e.fields).length) setErrors(e.fields);
      else if (e instanceof ApiClientError && e.status === 401) setErrors({ currentPassword: "That isn't your current password" });
      else setErrors({ form: messageOf(e) });
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Your account" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your details">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="text-muted">Name</dt>
            <dd className="font-semibold">{user.name}</dd>
            <dt className="text-muted">Email</dt>
            <dd className="font-semibold break-all">{user.email}</dd>
            <dt className="text-muted">Role</dt>
            <dd>
              <span className="font-semibold">{roleLabel}</span>
              <span className="block text-step--1 text-muted">{ROLE_DESCRIPTIONS[user.role]}</span>
            </dd>
          </dl>
          <p className="mt-3 text-step--1 text-muted">To change your name, email or role, ask an admin.</p>
        </Panel>
        <Panel title="Change your password" description="You'll be signed out everywhere and asked to sign in again.">
          <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
            <input type="text" name="username" autoComplete="username" value={user.email} readOnly hidden />
            <TextInput label="Current password" type="password" autoComplete="current-password" value={current} onValue={setCurrent} error={errors.currentPassword} />
            <TextInput label="New password" type="password" autoComplete="new-password" help={`At least ${PASSWORD_MIN} characters. A short sentence is easy to remember and hard to guess.`} value={next} onValue={setNext} error={errors.newPassword} />
            <TextInput label="New password again" type="password" autoComplete="new-password" value={repeat} onValue={setRepeat} error={errors.repeat} />
            {errors.form ? <ErrorBlock message={errors.form} /> : null}
            <div>
              <Btn type="submit" variant="primary" loading={busy}>
                Change password
              </Btn>
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}

const PAGE_SIZE = 50;

export function ActivityScreen() {
  const { can } = useSession();
  if (!can("audit.read")) return <ErrorBlock message="The activity log is available to editors and admins." />;
  return <ActivityLog />;
}

function ActivityLog() {
  const [page, setPage] = useState(1);
  const fetchPage = useCallback(() => dashboardApi.audit({ page, pageSize: PAGE_SIZE }), [page]);
  const { data, error, reload: load } = useResource<{ items: AuditEntry[]; total: number }>(fetchPage);

  return (
    <>
      <PageHeader title="Activity log" description="Every change made in the CMS: who, what and when. Newest first." />
      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!data && !error ? <LoadingBlock /> : null}
      {data ? (
        <ol className="flex flex-col border border-line bg-surface">
          {data.items.map((e) => (
            <li key={e.id} className="grid gap-1 border-b border-line px-4 py-3 last:border-b-0 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-4">
              <span className="text-step--1 text-muted tabular-nums">{formatDateTime(e.at)}</span>
              <span>
                <span className="font-semibold">{e.actor?.name ?? "System"}</span>
                <span className="text-muted"> · </span>
                {e.summary}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {data ? <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} /> : null}
    </>
  );
}
