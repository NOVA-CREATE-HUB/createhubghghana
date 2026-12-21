"use client";

import { CONTENT_TYPE_LABELS, type Capability, type SessionUser } from "@create/contract";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { GHANA_MARK } from "@/components/site/tour-map/ghana-geo";
import { cx } from "@/components/ui/cx";
import { authApi, hardNavigate, messageOf, submissionsApi } from "@/lib/api-client";
import { useConfirm } from "./dialog";
import { CONTENT_NAV_ORDER } from "./form/content-specs";
import { SessionProvider, useSession } from "./session";
import { useToast } from "./toast";
import { useResource } from "./use-resource";
import { Btn, ErrorBlock, LoadingBlock } from "./ui";

// ---------- unsaved-changes guard ----------

type Guard = () => Promise<boolean>;
const GuardContext = createContext<(guard: Guard | null) => void>(() => undefined);

/** Editors register a guard; leaving the page first tries to save, then asks. */
export function useNavigationGuard(guard: Guard | null) {
  const set = useContext(GuardContext);
  useEffect(() => {
    set(guard);
    return () => set(null);
  }, [guard, set]);
}

function isPlainInternalClick(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const anchor = (event.target as Element | null)?.closest?.("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return anchor;
}

// ---------- navigation ----------

type NavItem = { href: string; label: string; cap?: Capability; badge?: number; exact?: boolean };

function useNavGroups(newSubmissions: number): { label: string; items: NavItem[] }[] {
  return [
    {
      label: "",
      items: [{ href: "/admin", label: "Dashboard", exact: true }],
    },
    {
      label: "Site",
      items: [
        { href: "/admin/homepage", label: "Homepage" },
        { href: "/admin/navigation", label: "Menus and links" },
      ],
    },
    {
      label: "Content",
      items: CONTENT_NAV_ORDER.map((type) => ({ href: `/admin/content/${type}`, label: CONTENT_TYPE_LABELS[type].plural })),
    },
    {
      label: "Library and inbox",
      items: [
        { href: "/admin/media", label: "Media library" },
        { href: "/admin/inbox", label: "Forms inbox", badge: newSubmissions },
      ],
    },
    {
      label: "Administration",
      items: [
        { href: "/admin/settings", label: "Site settings" },
        { href: "/admin/users", label: "Users and roles", cap: "users.manage" },
        { href: "/admin/activity", label: "Activity log", cap: "audit.read" },
      ],
    },
  ];
}

function BrandMark() {
  // Unique per instance: the sidebar copy is display:none on phones, and a
  // gradient referenced from a hidden copy doesn't paint.
  const gradient = useId();
  return (
    <svg viewBox={`0 0 ${GHANA_MARK.width} ${GHANA_MARK.height}`} aria-hidden="true" className="h-8 w-auto shrink-0">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-paper)" />
          <stop offset="1" stopColor="var(--color-teal)" />
        </linearGradient>
      </defs>
      <path d={GHANA_MARK.path} fill={`url(#${gradient})`} />
    </svg>
  );
}

function Sidebar({ newSubmissions, onNavigate }: { newSubmissions: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, roleLabel, can } = useSession();
  const groups = useNavGroups(newSubmissions);
  const toast = useToast();

  const signOut = async () => {
    try {
      await authApi.logout();
    } catch (e) {
      toast.error(messageOf(e));
    }
    hardNavigate("/admin/login?signedOut=1");
  };

  return (
    <div className="on-night flex h-full flex-col bg-night text-paper">
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <BrandMark />
        <div className="leading-tight">
          <p className="font-display text-[1.25rem] font-bold">CREATE Hub</p>
          <p className="text-step--1 text-on-night-muted">Content manager</p>
        </div>
      </div>
      <nav aria-label="CMS" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.label || "main"} className="mt-3 first:mt-0">
            {group.label ? <p className="px-2 pb-1 text-step--1 text-on-night-muted">{group.label}</p> : null}
            <ul className="flex flex-col">
              {group.items
                .filter((item) => !item.cap || can(item.cap))
                .map((item) => {
                  const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cx(
                          "flex min-h-9 items-center gap-2.5 rounded-control px-2 py-1 text-[0.9375rem] font-semibold no-underline",
                          active ? "bg-paper text-night" : "text-paper hover:bg-night-hover",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cx("size-2 shrink-0 rounded-node border-2", active ? "border-teal-ink bg-teal-ink" : "border-on-night-muted")}
                        />
                        <span className="flex-1">{item.label}</span>
                        {item.badge ? (
                          <span className="rounded-node bg-sika px-2 text-step--1 font-bold text-night">
                            {item.badge}
                            <span className="sr-only"> new</span>
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-night-hover px-5 py-4 text-step--1">
        <a href="/" target="_blank" rel="noreferrer" className="mb-3 flex items-center gap-2 font-semibold text-teal underline underline-offset-2">
          View live site<span className="sr-only"> (opens in a new tab)</span>
        </a>
        <p className="truncate font-semibold">{user.name}</p>
        <p className="truncate text-on-night-muted">
          {roleLabel} · {user.email}
        </p>
        <div className="mt-2 flex gap-3">
          <Link href="/admin/account" onClick={onNavigate} className="underline underline-offset-2">
            Your account
          </Link>
          <button type="button" onClick={() => void signOut()} className="underline underline-offset-2">
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function Drawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label="CMS menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-0 h-dvh max-h-dvh w-[min(20rem,88vw)] max-w-none bg-night p-0 backdrop:bg-night/60"
    >
      {open ? children : null}
    </dialog>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const pathname = usePathname();
  const router = useRouter();
  const confirm = useConfirm();
  const guardRef = useRef<Guard | null>(null);
  const setGuard = useCallback((g: Guard | null) => {
    guardRef.current = g;
  }, []);

  useEffect(() => {
    let alive = true;
    submissionsApi
      .list({ status: "new", pageSize: 1 })
      .then((r) => alive && setNewCount(r.total))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const guard = guardRef.current;
      if (!guard) return;
      const anchor = isPlainInternalClick(event);
      if (!anchor) return;
      event.preventDefault();
      event.stopPropagation();
      const href = anchor.getAttribute("href") ?? "/admin";
      void guard().then(async (saved) => {
        const leave =
          saved ||
          (await confirm({
            title: "Leave without saving?",
            body: "Your latest changes haven't been saved. If you leave now they will be lost.",
            confirmLabel: "Leave without saving",
            cancelLabel: "Stay on this page",
            danger: true,
          }));
        if (leave) {
          guardRef.current = null;
          router.push(href);
        }
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [confirm, router]);

  return (
    <GuardContext.Provider value={setGuard}>
      <a
        href="#cms-main"
        className="sr-only z-50 rounded-control bg-sika px-3 py-2 font-semibold text-night focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to main content
      </a>
      <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh lg:block">
          <Sidebar newSubmissions={newCount} />
        </aside>
        <div className="min-w-0">
          <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-night-hover bg-night px-4 py-2.5 text-paper lg:hidden on-night">
            <div className="flex items-center gap-2">
              <BrandMark />
              <span className="font-display text-[1.125rem] font-bold">CREATE Hub CMS</span>
            </div>
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-expanded={drawer}
              className="min-h-10 rounded-control border-2 border-paper px-3 font-semibold"
            >
              Menu
              {newCount ? <span className="ml-1.5 rounded-node bg-sika px-1.5 text-step--1 text-night">{newCount}</span> : null}
            </button>
          </div>
          <main id="cms-main" tabIndex={-1} className="mx-auto w-full max-w-[96rem] px-4 pt-5 pb-16 sm:px-6 lg:px-8 lg:pt-7">
            {children}
          </main>
        </div>
      </div>
      <Drawer open={drawer} onClose={() => setDrawer(false)}>
        <div className="flex h-full flex-col">
          <div className="flex justify-end bg-night px-3 pt-3">
            <Btn size="sm" variant="secondary" onClick={() => setDrawer(false)}>
              Close menu
            </Btn>
          </div>
          <div className="min-h-0 flex-1">
            <Sidebar newSubmissions={newCount} onNavigate={() => setDrawer(false)} />
          </div>
        </div>
      </Drawer>
    </GuardContext.Provider>
  );
}

/** Loads the signed-in user, then shows the CMS chrome. 401 → sign-in page (handled by the API client). */
export function CmsShell({ children }: { children: ReactNode }) {
  const fetchMe = useCallback(() => authApi.me().then((r) => r.user), []);
  const { data: user, error, reload } = useResource<SessionUser>(fetchMe);

  if (error && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <ErrorBlock message={error} onRetry={reload} />
      </div>
    );
  }
  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <LoadingBlock label="Checking your sign-in…" />
      </div>
    );
  }
  return (
    <SessionProvider user={user}>
      <Frame>{children}</Frame>
    </SessionProvider>
  );
}
