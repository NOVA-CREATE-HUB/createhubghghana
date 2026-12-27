"use client";

import { CONTENT_TYPE_LABELS, type Capability, type SessionUser } from "@create/contract";
import { BrandMark as SiteMark } from "@/components/site/brand-mark";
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
import { GHANA_DOTS } from "@/components/site/home-v6/art";
import { cx } from "@/components/ui/cx";
import { authApi, hardNavigate, messageOf, submissionsApi } from "@/lib/api-client";
import { useConfirm } from "./dialog";
import { CONTENT_NAV_ORDER } from "./form/content-specs";
import { SessionProvider, useSession } from "./session";
import { useToast } from "./toast";
import { useResource } from "./use-resource";
import { ErrorBlock, LoadingBlock, SectionTabsContext, type SectionTabsValue } from "./ui";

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

/**
 * Five places in the main menu, two under "General". Related screens sit
 * under one entry and are switched with tabs at the top of the page (see
 * SECTIONS): every screen keeps its own address, so deep links still work.
 */
type NavItem = {
  key: string;
  href: string;
  label: string;
  icon: string;
  /** Pathnames this entry is "current" for. */
  match: (pathname: string) => boolean;
  badge?: number;
};

type Tab = { href: string; label: string; cap?: Capability };
type Section = { key: string; label: string; tabs: Tab[] };

const SECTIONS: Section[] = [
  {
    key: "content",
    label: "Content types",
    tabs: CONTENT_NAV_ORDER.map((type) => ({ href: `/admin/content/${type}`, label: CONTENT_TYPE_LABELS[type].plural })),
  },
  {
    key: "site",
    label: "Site sections",
    tabs: [
      { href: "/admin/homepage", label: "Homepage" },
      { href: "/admin/navigation", label: "Menus and links" },
      { href: "/admin/settings", label: "Site settings" },
    ],
  },
  {
    key: "people",
    label: "People sections",
    tabs: [
      { href: "/admin/users", label: "Users and roles", cap: "users.manage" },
      { href: "/admin/activity", label: "Activity log", cap: "audit.read" },
    ],
  },
];

const under = (...prefixes: string[]) => (pathname: string) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

function useNav(newSubmissions: number): { main: NavItem[]; general: NavItem[] } {
  const { can } = useSession();
  let peopleHref: string | null = null;
  if (can("users.manage")) peopleHref = "/admin/users";
  else if (can("audit.read")) peopleHref = "/admin/activity";
  const main: NavItem[] = [
    { key: "dashboard", href: "/admin", label: "Dashboard", icon: "dashboard", match: (p) => p === "/admin" },
    { key: "content", href: "/admin/content/programme", label: "Content", icon: "content", match: under("/admin/content") },
    { key: "inbox", href: "/admin/inbox", label: "Inbox", icon: "inbox", match: under("/admin/inbox"), badge: newSubmissions },
    { key: "media", href: "/admin/media", label: "Media library", icon: "media", match: under("/admin/media") },
    { key: "site", href: "/admin/homepage", label: "Site", icon: "site", match: under("/admin/homepage", "/admin/navigation", "/admin/settings") },
  ];
  const general: NavItem[] = [
    ...(peopleHref
      ? [{ key: "people", href: peopleHref, label: "People", icon: "people", match: under("/admin/users", "/admin/activity") }]
      : []),
    { key: "account", href: "/admin/account", label: "Your account", icon: "account", match: under("/admin/account") },
  ];
  return { main, general };
}

/** Tabs for the current page, when it is one of a section's lists (not an item inside it). */
function useSectionTabs(): SectionTabsValue | null {
  const pathname = usePathname();
  const { can } = useSession();
  for (const section of SECTIONS) {
    const tabs = section.tabs.filter((t) => !t.cap || can(t.cap));
    if (tabs.length < 2 || !tabs.some((t) => t.href === pathname)) continue;
    return { label: section.label, items: tabs.map(({ href, label }) => ({ href, label })) };
  }
  return null;
}

// ---------- icons (16px line icons, drawn for the CMS) ----------

const ICON_PATHS: Record<string, string> = {
  dashboard: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  home: "M2.5 7.2 8 2.8l5.5 4.4v6.3h-3.7V10H6.2v3.5H2.5z",
  site: "M8 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM2 8h12M8 2c1.6 1.7 2.4 3.7 2.4 6S9.6 12.3 8 14M8 2C6.4 3.7 5.6 5.7 5.6 8s.8 4.3 2.4 6",
  content: "M8 2.5l5.5 3L8 8.5l-5.5-3zM2.5 8.5 8 11.5l5.5-3M2.5 11 8 14l5.5-3",
  people: "M6 7.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5zM2 13c.4-2.2 2-3.5 4-3.5s3.6 1.3 4 3.5M10.5 3.2a2.2 2.2 0 0 1 0 4.2M12 9.7c1 .5 1.8 1.6 2 3.3",
  menus: "M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.6M2.5 8h.6M2.5 12h.6",
  bell: "M4 11.5V7a4 4 0 0 1 8 0v4.5l1 1.5H3zM6.5 13.5a1.5 1.5 0 0 0 3 0",
  programme: "M8 2.5l5.5 3L8 8.5l-5.5-3zM2.5 8.5 8 11.5l5.5-3M2.5 11 8 14l5.5-3",
  event: "M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3",
  post: "M2.5 3h9v10.5h-9zM11.5 6h2v6a1.5 1.5 0 0 1-1.5 1.5M5 6h4M5 8.5h4M5 11h2.5",
  story: "M2.5 3.5h11v7.5H8l-3 2.5V11H2.5z",
  page: "M4 2.5h5l3 3v8H4zM9 2.5v3h3",
  resource: "M8 2.5v7M5 6.5l3 3 3-3M3 12.5h10",
  report: "M4 2.5h8v11H4zM6.5 11V8.5M8 11V6.5M9.5 11V9",
  partner: "M6 10l4-4M5.2 7.6 3.8 9a2.3 2.3 0 0 0 3.2 3.2l1.4-1.4M10.8 8.4 12.2 7A2.3 2.3 0 0 0 9 3.8L7.6 5.2",
  impact_stat: "M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5",
  tour_stop: "M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14zM8 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  team_member: "M6 7.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5zM2 13c.4-2.2 2-3.5 4-3.5s3.6 1.3 4 3.5M10.5 3.2a2.2 2.2 0 0 1 0 4.2M12 9.7c1 .5 1.8 1.6 2 3.3",
  media: "M2.5 3h11v10h-11zM2.5 11l3.5-3.5 3 3 2-2 2.5 2.5M10.5 6.5h.01",
  inbox: "M2.5 9h3l1 2h3l1-2h3M2.5 9 4 3.5h8L13.5 9v4.5h-11z",
  settings: "M3 4.5h6M12 4.5h1M3 11.5h1M7 11.5h6M10.5 3v3M5.5 10v3",
  users: "M8 2.5 13 4.5V8c0 3-2.2 5-5 6-2.8-1-5-3-5-6V4.5z",
  activity: "M2 8h2.5l1.5-3.5 3 7 1.5-3.5H14",
  external: "M6 3.5H3.5v9h9V10M9 3.5h3.5V7M12.5 3.5 7 9",
  signout: "M6.5 2.5h-3v11h3M10 5l3 3-3 3M13 8H6.5",
  chevron: "M4.5 6.5 8 10l3.5-3.5",
  collapse: "M10 4 6 8l4 4",
  account: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.5-2.5 2.5-4 5-4s4.5 1.5 5 4",
  search: "M7 11.75a4.75 4.75 0 1 0 0-9.5 4.75 4.75 0 0 0 0 9.5zM10.5 10.5 14 14",
  plus: "M8 3.5v9M3.5 8h9",
};

export function CmsIcon({ name, className = "size-[1.125rem]" }: { name: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cx("shrink-0", className)}>
      <path d={ICON_PATHS[name] ?? ICON_PATHS.page} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- brand marks ----------

const dotsCache = new Map<string, string>();

/** The home page's dot map of Ghana as an image URL, recoloured. Decoded once as an image, not thousands of DOM nodes. */
export function ghanaDotsUrl(tone: "night" | "light"): string {
  let url = dotsCache.get(tone);
  if (!url) {
    const dots = tone === "light" ? GHANA_DOTS.dots.replace(/fill="#[0-9a-fA-F]{3,6}"/g, 'fill="#ffffff"') : GHANA_DOTS.dots;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${GHANA_DOTS.viewBox}">${dots}</svg>`;
    url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    dotsCache.set(tone, url);
  }
  return url;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

function NewBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex min-w-6 items-center justify-center rounded-full bg-sika px-1.5 text-xs leading-[1.375rem] font-bold text-night tabular-nums",
        className,
      )}
    >
      {count}
      <span className="sr-only"> new</span>
    </span>
  );
}

function useSignOut() {
  const toast = useToast();
  return async () => {
    try {
      await authApi.logout();
    } catch (e) {
      toast.error(messageOf(e));
    }
    hardNavigate("/admin/login?signedOut=1");
  };
}

// ---------- sidebar ----------

const COLLAPSE_KEY = "cms.sidebar";

/** Desktop only: the sidebar can fold to an icon rail. Remembered per browser. */
function useCollapsed(): [boolean, (next: boolean) => void] {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return typeof window !== "undefined" && window.localStorage.getItem(COLLAPSE_KEY) === "collapsed";
    } catch {
      return false;
    }
  });
  const set = (next: boolean) => {
    setCollapsed(next);
    try {
      window.localStorage.setItem(COLLAPSE_KEY, next ? "collapsed" : "open");
    } catch {
      // Private mode: just don't remember.
    }
  };
  return [collapsed, set];
}

const ROW = "flex h-12 w-full items-center gap-3.5 rounded-[12px] text-left text-sm no-underline transition-colors duration-(--dur-feedback)";

function NavLink({ item, pathname, collapsed, onNavigate }: { item: NavItem; pathname: string; collapsed: boolean; onNavigate?: () => void }) {
  const active = item.match(pathname);
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={cx(
        ROW,
        "relative",
        collapsed ? "justify-center px-0" : "px-3.5",
        active ? "bg-(--cms-mint) font-semibold text-night" : "font-medium text-night hover:bg-paper",
      )}
    >
      <span className={active ? "text-teal-ink" : "text-muted"}>
        <CmsIcon name={item.icon} className="size-5" />
      </span>
      <span className={collapsed ? "sr-only" : "min-w-0 flex-1 truncate"}>{item.label}</span>
      {item.badge ? (
        <NewBadge
          count={item.badge}
          className={collapsed ? "absolute top-1 right-1 min-w-5 px-1 text-xs leading-[1.125rem] ring-2 ring-surface" : ""}
        />
      ) : null}
    </Link>
  );
}

function SidebarBrand({ collapsed, onNavigate, onClose }: { collapsed: boolean; onNavigate?: () => void; onClose?: () => void }) {
  return (
    <div className={cx("flex shrink-0 items-center gap-3 pt-7 pb-6", collapsed ? "justify-center px-3" : "px-6", onClose ? "pr-4" : "")}>
      <Link
        href="/admin"
        onClick={onNavigate}
        title={collapsed ? "CREATE Hub Ghana: dashboard" : undefined}
        className={cx("flex min-w-0 flex-1 items-center gap-3 rounded-[10px] no-underline", collapsed ? "justify-center" : "")}
      >
        <SiteMark className="h-10" />
        <span className={collapsed ? "sr-only" : "min-w-0 leading-none"}>
          <span className="block truncate font-display text-lg font-bold text-night">CREATE Hub Ghana</span>
          <span className="mt-1 block text-xs text-muted">Content manager</span>
        </span>
      </Link>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-paper hover:text-night"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          </svg>
          <span className="sr-only">Close menu</span>
        </button>
      ) : null}
    </div>
  );
}

/** View the live site and sign out, at the end of the "General" list. */
function GeneralExtras({ collapsed }: { collapsed: boolean }) {
  const signOut = useSignOut();
  const row = cx(ROW, "font-medium text-night hover:bg-paper", collapsed ? "justify-center" : "px-3.5");
  const text = collapsed ? "sr-only" : "";
  return (
    <>
      <li>
        <a href="/" target="_blank" rel="noreferrer" title={collapsed ? "View live site" : undefined} className={row}>
          <span className="text-muted">
            <CmsIcon name="external" className="size-5" />
          </span>
          <span className={text}>View live site</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </li>
      <li>
        <button type="button" onClick={() => void signOut()} title={collapsed ? "Sign out" : undefined} className={row}>
          <span className="text-muted">
            <CmsIcon name="signout" className="size-5" />
          </span>
          <span className={text}>Sign out</span>
        </button>
      </li>
    </>
  );
}

function SidebarUser({ collapsed, onCollapse }: { collapsed: boolean; onCollapse?: (next: boolean) => void }) {
  const { user, roleLabel } = useSession();
  const foldLabel = collapsed ? "Expand the menu" : "Collapse the menu";
  return (
    <div className={cx("shrink-0 border-t border-line", collapsed ? "flex flex-col items-center gap-3 px-3 py-5" : "flex items-center gap-3 px-5 py-5")}>
      <span
        aria-hidden="true"
        title={collapsed ? `${user.name} (${roleLabel})` : undefined}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-night font-display text-sm font-bold text-surface"
      >
        {initials(user.name)}
      </span>
      <span className={collapsed ? "sr-only" : "min-w-0 flex-1 leading-tight"}>
        <span className="block truncate text-sm font-semibold text-night">{user.name}</span>
        <span className="mt-0.5 block truncate text-xs text-muted" title={user.email}>
          {user.email}
        </span>
        <span className="sr-only">, {roleLabel}</span>
      </span>
      {onCollapse ? (
        <button
          type="button"
          onClick={() => onCollapse(!collapsed)}
          title={foldLabel}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[8px] border border-line bg-surface text-muted transition-colors hover:border-night hover:text-night"
        >
          <CmsIcon name="collapse" className={cx("size-4 transition-transform", collapsed ? "rotate-180" : "")} />
          <span className="sr-only">{foldLabel}</span>
        </button>
      ) : null}
    </div>
  );
}

function Sidebar({
  newSubmissions,
  onNavigate,
  onClose,
  collapsed = false,
  onCollapse,
}: {
  newSubmissions: number;
  onNavigate?: () => void;
  /** Set inside the phone drawer: shows a close button in the header. */
  onClose?: () => void;
  collapsed?: boolean;
  /** Set on desktop: shows the fold button by the user's name. */
  onCollapse?: (next: boolean) => void;
}) {
  const pathname = usePathname();
  const { main, general } = useNav(newSubmissions);
  const generalId = useId();

  return (
    <div className="flex h-full flex-col bg-surface text-night">
      <SidebarBrand collapsed={collapsed} onNavigate={onNavigate} onClose={onClose} />
      <nav aria-label="CMS" className={cx("cms-scroll min-h-0 flex-1 overflow-y-auto pt-2 pb-6", collapsed ? "px-3" : "px-4")}>
        <ul className="flex flex-col gap-1">
          {main.map((item) => (
            <li key={item.key}>
              <NavLink item={item} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
        <div className={cx("my-6 border-t border-line", collapsed ? "mx-1" : "mx-3.5")} />
        <p id={generalId} className={collapsed ? "sr-only" : "mb-2 px-3.5 text-xs font-semibold tracking-[0.1em] text-muted uppercase"}>
          General
        </p>
        <ul aria-labelledby={generalId} className="flex flex-col gap-1">
          {general.map((item) => (
            <li key={item.key}>
              <NavLink item={item} pathname={pathname} collapsed={collapsed} onNavigate={onNavigate} />
            </li>
          ))}
          <GeneralExtras collapsed={collapsed} />
        </ul>
      </nav>
      <SidebarUser collapsed={collapsed} onCollapse={onCollapse} />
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
      className={cx(
        "m-0 h-dvh max-h-dvh w-[min(20rem,88vw)] max-w-none border-r border-line bg-surface p-0 shadow-float backdrop:bg-night/40",
        "transition-[translate,opacity] duration-(--dur-base) ease-(--ease-out) starting:-translate-x-4 starting:opacity-0 motion-reduce:transition-none",
      )}
    >
      {open ? children : null}
    </dialog>
  );
}

// ---------- phone and tablet bar ----------

/** Below 1024px the sidebar lives in a drawer; this bar opens it. */
function PhoneBar({ newCount, drawer, onMenu }: { newCount: number; drawer: boolean; onMenu: () => void }) {
  return (
    <div className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 sm:px-8 lg:hidden">
      <Link href="/admin" className="flex min-w-0 items-center gap-2.5 rounded-[10px] no-underline">
        <SiteMark className="h-8" />
        <span className="truncate font-display text-base font-bold text-night">CREATE Hub Ghana</span>
      </Link>
      <Link
        href="/admin/inbox?status=new"
        title="New form submissions"
        className="relative ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-full text-night no-underline hover:bg-paper"
      >
        <CmsIcon name="bell" className="size-5" />
        <span className="sr-only">New form submissions</span>
        {newCount ? (
          <NewBadge count={newCount} className="absolute top-0 right-0 min-w-5 translate-x-1/4 -translate-y-1/4 px-1 text-xs leading-[1.125rem] ring-2 ring-surface" />
        ) : null}
      </Link>
      <button
        type="button"
        onClick={onMenu}
        aria-expanded={drawer}
        className="-mr-1 inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-line px-3 text-sm font-semibold text-night hover:border-night sm:px-4"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
          <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="max-sm:sr-only">Menu</span>
      </button>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [collapsed, setCollapsed] = useCollapsed();
  const tabs = useSectionTabs();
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
        className="sr-only z-50 rounded-control bg-sika px-3 py-2 text-step--1 font-semibold text-night focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to main content
      </a>
      <div
        className={cx(
          "min-h-dvh bg-paper lg:grid lg:transition-[grid-template-columns] lg:duration-(--dur-base) motion-reduce:transition-none",
          collapsed ? "lg:grid-cols-[5.5rem_minmax(0,1fr)]" : "lg:grid-cols-[var(--cms-sidebar)_minmax(0,1fr)]",
        )}
      >
        <aside className="hidden border-r border-line bg-surface lg:block">
          <div className="sticky top-0 h-dvh">
            <Sidebar newSubmissions={newCount} collapsed={collapsed} onCollapse={setCollapsed} />
          </div>
        </aside>
        <div className="min-w-0">
          <PhoneBar newCount={newCount} drawer={drawer} onMenu={() => setDrawer(true)} />
          <main
            id="cms-main"
            tabIndex={-1}
            className="mx-auto w-full max-w-[100rem] px-5 pt-7 pb-20 outline-none sm:px-8 sm:pt-9 xl:px-12 xl:pt-11"
          >
            <SectionTabsContext.Provider value={tabs}>{children}</SectionTabsContext.Provider>
          </main>
        </div>
      </div>
      <Drawer open={drawer} onClose={() => setDrawer(false)}>
        <Sidebar newSubmissions={newCount} onNavigate={() => setDrawer(false)} onClose={() => setDrawer(false)} />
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
      <div className="mx-auto max-w-lg px-4 py-16 text-step-0">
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
