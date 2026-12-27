"use client";

import { PASSWORD_MIN } from "@create/contract";
import { useState, type FormEvent } from "react";
import { ApiClientError, authApi, hardNavigate, messageOf } from "@/lib/api-client";
import { TextInput } from "../fields";
import { useSession } from "../session";
import { Btn, ErrorBlock, PageHeader, Panel } from "../ui";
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
      <PageHeader title="Your account" description="Your details and password." />
      <div className="grid max-w-6xl items-start gap-6 lg:grid-cols-2">
        <Panel title="Your details" description="Ask an admin to change your name, email or role.">
          <dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-6 gap-y-4 text-step-0">
            <dt className="text-muted">Name</dt>
            <dd className="font-semibold">{user.name}</dd>
            <dt className="text-muted">Email</dt>
            <dd className="font-semibold break-all">{user.email}</dd>
            <dt className="text-muted">Role</dt>
            <dd>
              <span className="font-semibold">{roleLabel}</span>
              <span className="mt-1 block text-step--1 text-muted">{ROLE_DESCRIPTIONS[user.role]}</span>
            </dd>
          </dl>
        </Panel>
        <Panel title="Change your password" description="You'll be signed out everywhere afterwards.">
          <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
            <input type="text" name="username" autoComplete="username" value={user.email} readOnly hidden />
            <TextInput label="Current password" type="password" autoComplete="current-password" value={current} onValue={setCurrent} error={errors.currentPassword} />
            <TextInput label="New password" type="password" autoComplete="new-password" help={`At least ${PASSWORD_MIN} characters. A short sentence works well.`} value={next} onValue={setNext} error={errors.newPassword} />
            <TextInput label="New password again" type="password" autoComplete="new-password" value={repeat} onValue={setRepeat} error={errors.repeat} />
            {errors.form ? <ErrorBlock message={errors.form} /> : null}
            <div className="pt-1">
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
