"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ApiClientError, authApi, hardNavigate, messageOf } from "@/lib/api-client";
import { BrandMark } from "@/components/site/brand-mark";
import { CmsIcon } from "../shell";
import { Notice } from "../ui";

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
    <main className="min-h-dvh bg-paper text-night lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      {/* Form side: no box, the form sits on the page like the public site's sections. */}
      <div className="flex min-h-dvh flex-col px-6 pt-5 pb-5 sm:px-12 lg:px-16 lg:pt-8 lg:pb-8 xl:px-24">
        <header className="flex items-center">
          <Link href="/" className="flex items-center gap-3 rounded-[8px] no-underline">
            <BrandMark className="h-11" />
            <span className="leading-none">
              <span className="block font-display text-[1.25rem] font-bold whitespace-nowrap">CREATE Hub Ghana</span>
              <span className="mt-1 block text-[0.8125rem] text-muted">Content manager</span>
            </span>
          </Link>
        </header>

        <div className="flex flex-1 items-center py-4 [@media(min-height:860px)]:py-10">
          <div className="cms-rise w-full max-w-[25rem]">
            <h1 className="font-display text-[2.25rem] leading-[1.1] font-bold lg:text-[2.5rem]">Sign in</h1>
            <p className="mt-2 text-[1rem] leading-relaxed text-muted">
              Welcome back. Use the email address and password your admin gave you.
            </p>
            {notice ? (
              <Notice tone="success" className="mt-6">
                {notice}
              </Notice>
            ) : null}
            <form className="mt-7 flex flex-col gap-5 [@media(max-height:760px)]:mt-5 [@media(max-height:760px)]:gap-4" onSubmit={submit} noValidate method="post" action="/admin/login">
              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-[0.875rem] font-semibold">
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
                  placeholder="you@createhubghana.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? "login-error" : undefined}
                  className={inputClass}
                  disabled={checking}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="password" className="text-[0.875rem] font-semibold">
                  Password
                </label>
                <PasswordInput value={password} onChange={setPassword} invalid={Boolean(error)} disabled={checking} />
                <p className="text-[0.8125rem] text-muted [@media(max-height:660px)]:hidden">Forgotten it? Ask a CMS admin to reset it for you.</p>
              </div>
              {error ? (
                <p
                  id="login-error"
                  role="alert"
                  className="rounded-[10px] border border-danger/40 bg-(--cms-danger-tint) px-4 py-3 text-[0.875rem] font-semibold text-danger"
                >
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={checking || busy}
                aria-busy={busy || undefined}
                className="btn btn-solid btn-lg mt-1 self-start max-sm:w-full"
              >
                <span className="bl">{busy ? "Signing in…" : "Sign in"}</span>
                <span className="bi" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </button>
            </form>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[0.8125rem] text-muted">
          <p className="max-w-[26rem] [@media(max-height:760px)]:hidden">For CREATE Hub staff and volunteers. Sign-ins are recorded in the activity log.</p>
          <Link href="/" className="inline-flex items-center gap-1.5 font-medium text-night underline-offset-4 hover:underline">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
              <path d="M13 8H3m4-4L3 8l4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to the website
          </Link>
        </footer>
      </div>

      {/* Photo side: the real photo, untinted, in a rounded frame, with what the CMS is for. */}
      <aside aria-label="About the content manager" className="hidden p-4 lg:block">
        <div className="sticky top-4 h-[calc(100dvh-2rem)] overflow-hidden rounded-[16px] bg-night">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/v6/photos/impact-girls.webp"
            alt="Three secondary school students in uniform walking and talking outside their school."
            className="size-full object-cover object-[50%_45%]"
          />
          <div className="cms-rise absolute bottom-6 left-6 hidden w-[24rem] xl:block rounded-[12px] bg-surface p-6 text-night shadow-[0_18px_40px_-20px_rgb(22_17_56/0.45)]">
            <p className="text-[0.75rem] font-semibold tracking-[0.08em] text-teal-ink uppercase">In the content manager</p>
            <ul className="mt-4 flex flex-col gap-3.5">
              {FEATURES.map((f) => (
                <li key={f.text} className="flex items-center gap-3.5">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full ${f.tint}`}>
                    <CmsIcon name={f.icon} className="size-[1.125rem]" />
                  </span>
                  <span className="text-[0.9375rem] leading-snug">{f.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </main>
  );
}

const FEATURES = [
  { icon: "programme", text: "Update programmes, events and news", tint: "bg-[#E3F2EE] text-teal-ink" },
  { icon: "inbox", text: "Read what people send through the site", tint: "bg-[#FCF1D6] text-[#7A5400]" },
  { icon: "media", text: "Keep photos, logos and files in one place", tint: "bg-[#ECEAF3] text-night" },
];

const inputClass =
  "block h-[3.25rem] w-full rounded-[10px] border border-control/70 bg-surface px-4 text-[0.9375rem] text-night " +
  "placeholder:text-[#8a879c] transition-colors hover:border-control focus-visible:border-teal-ink " +
  "aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-paper disabled:text-muted";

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
        className={`${inputClass} pr-20`}
        disabled={disabled}
        required
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-pressed={shown}
        className="absolute top-1/2 right-1.5 inline-flex h-9 -translate-y-1/2 items-center rounded-full px-3 text-[0.8125rem] font-semibold text-muted hover:bg-(--cms-hover) hover:text-night"
      >
        {shown ? "Hide" : "Show"}
        <span className="sr-only"> password</span>
      </button>
    </div>
  );
}
