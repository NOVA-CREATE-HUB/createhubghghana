"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { GHANA_MARK } from "@/components/site/tour-map/ghana-geo";
import { ApiClientError, authApi, hardNavigate, messageOf } from "@/lib/api-client";
import { controlClass } from "../fields";
import { Btn, Notice } from "../ui";

/** Only same-site CMS or site paths; never another origin. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/admin";
  if (raw.startsWith("/admin/login")) return "/admin";
  return raw;
}

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code === "RATE_LIMITED") {
      const seconds = Number(error.details.retryAfterSeconds ?? 0);
      const minutes = Math.max(1, Math.ceil(seconds / 60));
      return `Too many sign-in attempts. For your security, wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
    }
    if (error.status === 401 || error.code === "UNAUTHENTICATED") {
      return "That email and password don't match an active account. Check them and try again.";
    }
  }
  return messageOf(error);
}

export function LoginScreen() {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The proxy sets this readable hint only when a session cookie exists.
  const [checking, setChecking] = useState(() => document.cookie.split("; ").includes("chg_has_session=1"));

  // Already signed in? Go straight on.
  useEffect(() => {
    if (!checking) return;
    authApi
      .me({ noAuthRedirect: true })
      .then(() => hardNavigate(next))
      .catch(() => setChecking(false));
  }, [checking, next]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await authApi.login(email.trim(), password);
      hardNavigate(next);
    } catch (e) {
      setError(loginErrorMessage(e));
      setBusy(false);
    }
  };

  let notice: string | null = null;
  if (params.get("signedOut")) notice = "You've signed out.";
  if (params.get("passwordChanged")) notice = "Password changed. Sign in with your new password.";

  return (
    <main className="flex min-h-dvh items-center justify-center bg-night px-4 py-10">
      <div className="w-full max-w-md">
        <div className="on-night mb-6 flex items-center gap-3 text-paper">
          <svg viewBox={`0 0 ${GHANA_MARK.width} ${GHANA_MARK.height}`} aria-hidden="true" className="h-12 w-auto">
            <defs>
              <linearGradient id="login-mark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--color-paper)" />
                <stop offset="1" stopColor="var(--color-teal)" />
              </linearGradient>
            </defs>
            <path d={GHANA_MARK.path} fill="url(#login-mark)" />
          </svg>
          <div>
            <p className="font-display text-[1.75rem] leading-none font-bold">CREATE Hub Ghana</p>
            <p className="text-on-night-muted">Content manager</p>
          </div>
        </div>
        <div className="rounded-panel border border-night bg-surface px-6 py-7 sm:px-8">
          <h1 className="font-body text-step-2 font-bold">Sign in</h1>
          <p className="mt-1 text-step--1 text-muted">For CREATE Hub staff and volunteers who look after the website.</p>
          {notice ? (
            <Notice tone="success" className="mt-4">
              {notice}
            </Notice>
          ) : null}
          <form className="mt-5 flex flex-col gap-4" onSubmit={submit} noValidate method="post" action="/admin/login">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="font-semibold">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "login-error" : undefined}
                className={`${controlClass} min-h-12`}
                disabled={checking}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="font-semibold">
                Password
              </label>
              <PasswordInput value={password} onChange={setPassword} invalid={Boolean(error)} disabled={checking} />
            </div>
            {error ? (
              <p id="login-error" role="alert" className="border-l-4 border-danger bg-surface px-3 py-2 text-step--1 font-semibold text-danger">
                {error}
              </p>
            ) : null}
            <Btn type="submit" variant="primary" loading={busy} disabled={checking} className="mt-1 min-h-12 w-full">
              Sign in
            </Btn>
          </form>
          <p className="mt-5 text-step--1 text-muted">
            Forgotten your password? Ask a CMS admin to reset it for you.
          </p>
        </div>
        <p className="mt-5 text-center text-step--1">
          <Link href="/" className="text-teal underline underline-offset-2">
            Back to the website
          </Link>
        </p>
      </div>
    </main>
  );
}

function PasswordInput({
  value,
  onChange,
  invalid,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  invalid: boolean;
  disabled: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        id="password"
        name="password"
        type={shown ? "text" : "password"}
        autoComplete="current-password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? "login-error" : undefined}
        className={`${controlClass} min-h-12 pr-20`}
        disabled={disabled}
        required
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-pressed={shown}
        className="absolute top-1/2 right-2 min-h-9 -translate-y-1/2 rounded-control px-2 text-step--1 font-semibold underline underline-offset-2"
      >
        {shown ? "Hide" : "Show"}
        <span className="sr-only"> password</span>
      </button>
    </div>
  );
}
