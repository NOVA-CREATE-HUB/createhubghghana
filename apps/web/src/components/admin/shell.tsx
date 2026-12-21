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
import { ErrorBlock, LoadingBlock, TitleSlotContext } from "./ui";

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

type NavItem = { href: string; label: string; icon: string; cap?: Capability; badge?: number; exact?: boolean };
type NavGroup = { label: string; icon: string; items: NavItem[] };

function useNavGroups(newSubmissions: number): NavGroup[] {
  return [
    {
      label: "",
      icon: "dashboard",
      items: [{ href: "/admin", label: "Dashboard", icon: "dashboard", exact: true }],
    },
    {
      label: "Site",
      icon: "home",
      items: [
        { href: "/admin/homepage", label: "Homepage", icon: "home" },
        { href: "/admin/navigation", label: "Menus and links", icon: "menus" },
      ],
    },
    {
      label: "Content",
      icon: "programme",
      items: CONTENT_NAV_ORDER.map((type) => ({ href: `/admin/content/${type}`, label: CONTENT_TYPE_LABELS[type].plural, icon: type })),
    },
    {
      label: "Library and inbox",
      icon: "inbox",
      items: [
        { href: "/admin/media", label: "Media library", icon: "media" },
        { href: "/admin/inbox", label: "Forms inbox", icon: "inbox", badge: newSubmissions },
      ],
    },
    {
      label: "Administration",
      icon: "users",
      items: [
        { href: "/admin/settings", label: "Site settings", icon: "settings" },
        { href: "/admin/users", label: "Users and roles", icon: "users", cap: "users.manage" },
        { href: "/admin/activity", label: "Activity log", icon: "activity", cap: "audit.read" },
      ],
    },
  ];
}

function isActive(item: NavItem, pathname: string): boolean {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

// ---------- icons (16px line icons, drawn for the CMS) ----------

const ICON_PATHS: Record<string, string> = {
  dashboard: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  home: "M2.5 7.2 8 2.8l5.5 4.4v6.3h-3.7V10H6.2v3.5H2.5z",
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
  account: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.5-2.5 2.5-4 5-4s4.5 1.5 5 4",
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
        "inline-flex min-w-6 items-center justify-center rounded-node bg-sika px-1.5 text-[0.75rem] leading-[1.375rem] font-bold text-night tabular-nums",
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

function DashboardLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex h-12 items-center gap-3 rounded-panel px-3 text-[1rem] no-underline transition-colors duration-(--dur-feedback)",
        active ? "bg-white/10 font-semibold text-surface" : "font-medium text-[#e4e1ef] hover:bg-white/6 hover:text-surface",
      )}
    >
      <span className={active ? "text-teal" : "text-on-night-muted"}>
        <CmsIcon name={item.icon} className="size-5" />
      </span>
      {item.label}
    </Link>
  );
}

function ChildLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cx(
        "relative flex h-9 items-center gap-2 rounded-control pr-2 pl-4 text-step-0 no-underline transition-colors duration-(--dur-feedback)",
        "before:absolute before:top-1/2 before:-left-px before:h-px before:w-2.5 before:bg-white/20",
        active ? "font-semibold text-surface before:bg-teal" : "text-on-night-muted hover:text-surface",
      )}
    >
      {active ? <span aria-hidden="true" className="absolute top-1/2 -left-[4.5px] size-2 -translate-y-1/2 rounded-node bg-teal" /> : null}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge ? <NewBadge count={item.badge} /> : null}
    </Link>
  );
}

function NavSection({ group, pathname, onNavigate }: { group: NavGroup; pathname: string; onNavigate?: () => void }) {
  const holdsActive = group.items.some((item) => isActive(item, pathname));
  const [choice, setChoice] = useState<boolean | null>(null);
  const listId = useId();
  if (!group.label) {
    const item = group.items[0];
    return <DashboardLink item={item} active={isActive(item, pathname)} onNavigate={onNavigate} />;
  }
  const open = choice ?? holdsActive;
  return (
    <div className={cx("mt-1.5 rounded-panel", holdsActive ? "bg-white/[0.07]" : "")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setChoice(!open)}
        className={cx(
          "flex h-12 w-full items-center gap-3 rounded-panel px-3 text-left text-[1rem] transition-colors",
          holdsActive ? "font-semibold text-surface" : "font-medium text-[#e4e1ef] hover:bg-white/6 hover:text-surface",
        )}
      >
        <span className={holdsActive ? "text-teal" : "text-on-night-muted"}>
          <CmsIcon name={group.icon} className="size-5" />
        </span>
        <span className="min-w-0 flex-1 truncate">{group.label}</span>
        <CmsIcon name="chevron" className={cx("size-4 text-on-night-muted transition-transform", open ? "rotate-180" : "")} />
      </button>
      <ul id={listId} hidden={!open} className="mr-2 mb-2 ml-[1.375rem] border-l border-white/20 pb-1">
        {group.items.map((item) => (
          <li key={item.href}>
            <ChildLink item={item} active={isActive(item, pathname)} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Sidebar({
  newSubmissions,
  onNavigate,
  onClose,
}: {
  newSubmissions: number;
  onNavigate?: () => void;
  /** Set inside the phone drawer: shows a close button in the header. */
  onClose?: () => void;
}) {
  const pathname = usePathname();
  const { can } = useSession();
  const signOut = useSignOut();
  const groups = useNavGroups(newSubmissions)
    .map((group) => ({ ...group, items: group.items.filter((item) => !item.cap || can(item.cap)) }))
    .filter((group) => group.items.length);

  return (
    <div className="on-night relative isolate flex h-full flex-col overflow-hidden bg-night text-paper">
      {/* The home page's dot map of Ghana, very faint, behind the menu. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={ghanaDotsUrl("light")}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -bottom-16 -z-10 w-[18rem] max-w-none opacity-[0.06] select-none"
      />
      <div className="flex h-(--cms-topbar) shrink-0 items-center gap-3 px-6">
        <SiteMark outline className="h-10" />
        <div className="min-w-0 flex-1 leading-none">
          <p className="font-display text-[1.25rem] font-bold whitespace-nowrap">CREATE Hub Ghana</p>
          <p className="mt-1 text-[0.8125rem] text-on-night-muted">Content manager</p>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-on-night-muted hover:bg-night-hover hover:text-paper"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
            <span className="sr-only">Close menu</span>
          </button>
        ) : null}
      </div>
      <nav aria-label="CMS" className="cms-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-6">
        {groups.map((group) => (
          <NavSection key={group.label || "main"} group={group} pathname={pathname} onNavigate={onNavigate} />
        ))}
      </nav>
      <div className="shrink-0 px-4 pb-5">
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex h-12 w-full items-center gap-3 rounded-panel px-3 text-[1rem] font-medium text-[#e4e1ef] hover:bg-white/6 hover:text-surface"
        >
          <span className="text-on-night-muted">
            <CmsIcon name="signout" className="size-5" />
          </span>
          Sign out
        </button>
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
      className="m-0 h-dvh max-h-dvh w-[min(var(--cms-sidebar),86vw)] max-w-none bg-night p-0 backdrop:bg-night/50"
    >
      {open ? children : null}
    </dialog>
  );
}

// ---------- top bar ----------

type Crumb = { group: string; label: string; href?: string };

/** Where the current page sits in the menu: its group, and the list it belongs to. */
function useCrumb(): Crumb {
  const pathname = usePathname();
  const groups = useNavGroups(0);
  if (pathname === "/admin/account") return { group: "", label: "Your account" };
  for (const group of groups) {
    const item = group.items.find((i) => isActive(i, pathname));
    if (item) return { group: group.label, label: item.label, href: pathname === item.href ? undefined : item.href };
  }
  return { group: "", label: "Content manager" };
}

/**
 * Shown in the top bar only when the screen sets no title of its own (the
 * editors, which carry the item's title in their own sticky bar): a quiet
 * breadcrumb instead of a second big title.
 */
function TopCrumb() {
  const crumb = useCrumb();
  return (
    <nav aria-label="You are here" data-title-fallback className="flex min-w-0 flex-1 items-center gap-2 text-step-0">
      {crumb.group ? (
        <>
          <span className="truncate text-muted max-sm:hidden">{crumb.group}</span>
          <CmsIcon name="chevron" className="size-4 -rotate-90 text-muted max-sm:hidden" />
        </>
      ) : null}
      {crumb.href ? (
        <Link href={crumb.href} className="truncate font-semibold text-night no-underline hover:text-teal-ink hover:underline hover:underline-offset-4">
          {crumb.label}
        </Link>
      ) : (
        <span className="truncate font-semibold text-night">{crumb.label}</span>
      )}
    </nav>
  );
}

const ROUND =
  "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full text-night no-underline transition-colors hover:bg-paper";

function AccountMenu() {
  const { user, roleLabel } = useSession();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex h-10 w-full items-center gap-3 rounded-control px-3 text-step-0 font-medium text-night no-underline hover:bg-paper";
  return (
    <div ref={wrap} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="flex h-12 items-center gap-3 rounded-full py-1 pr-1 pl-1 hover:bg-paper sm:pr-3"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-10 items-center justify-center rounded-node bg-night font-display text-[0.9375rem] font-bold text-surface ring-2 ring-sika ring-offset-2 ring-offset-surface"
        >
          {initials(user.name)}
        </span>
        <span className="hidden min-w-0 text-left leading-tight sm:block">
          <span className="block max-w-[11rem] truncate text-[0.9375rem] font-semibold text-night">{user.name}</span>
          <span className="block text-[0.8125rem] text-muted">{roleLabel}</span>
        </span>
        <span className="sr-only sm:hidden">
          {user.name}, {roleLabel}
        </span>
        <CmsIcon name="chevron" className={cx("hidden size-4 text-muted transition-transform sm:block", open ? "rotate-180" : "")} />
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute top-full right-0 z-40 mt-2 w-64 rounded-panel border border-line bg-surface p-2 shadow-float"
      >
        <p className="truncate px-3 pt-1 pb-2 text-[0.8125rem] text-muted" title={user.email}>
          {user.email}
        </p>
        <Link href="/admin/account" onClick={() => setOpen(false)} className={item}>
          <CmsIcon name="account" className="size-4 text-muted" />
          Your account
        </Link>
        <button type="button" onClick={() => void signOut()} className={item}>
          <CmsIcon name="signout" className="size-4 text-muted" />
          Sign out
        </button>
      </div>
    </div>
  );
}

function TopBar({
  newCount,
  drawer,
  onMenu,
  slotRef,
}: {
  newCount: number;
  drawer: boolean;
  onMenu: () => void;
  slotRef: (el: HTMLDivElement | null) => void;
}) {
  return (
    <div className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface px-4 sm:px-8 lg:h-20 xl:px-10">
      <button
        type="button"
        onClick={onMenu}
        aria-expanded={drawer}
        className="-ml-1 inline-flex size-10 shrink-0 items-center justify-center gap-2 rounded-full border border-night/20 text-[0.9375rem] font-semibold text-night hover:border-night sm:w-auto sm:px-4 lg:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
          <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="max-sm:sr-only">Menu</span>
      </button>
      {/* Screens put their h1 here through PageTitle / PageHeader (ui.tsx). */}
      <div ref={slotRef} data-title-slot className="flex min-w-0 flex-1" />
      <TopCrumb />
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <a href="/" target="_blank" rel="noreferrer" title="View live site" className={cx(ROUND, "max-sm:hidden")}>
          <CmsIcon name="external" className="size-5" />
          <span className="sr-only">View live site (opens in a new tab)</span>
        </a>
        <Link href="/admin/inbox?status=new" title="New form submissions" className={ROUND}>
          <CmsIcon name="bell" className="size-5" />
          <span className="sr-only">New form submissions</span>
          {newCount ? (
            <NewBadge count={newCount} className="absolute top-0 right-0 min-w-5 translate-x-1/4 -translate-y-1/4 px-1 text-[0.6875rem] leading-[1.125rem] ring-2 ring-surface" />
          ) : null}
        </Link>
        <span aria-hidden="true" className="mx-2 hidden h-8 w-px bg-line sm:block" />
        <AccountMenu />
      </div>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [titleSlot, setTitleSlot] = useState<HTMLElement | null>(null);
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
      <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[var(--cms-sidebar)_minmax(0,1fr)]">
        <aside className="hidden bg-night lg:block">
          <div className="sticky top-0 h-dvh">
            <Sidebar newSubmissions={newCount} />
          </div>
        </aside>
        <div className="min-w-0">
          <TopBar newCount={newCount} drawer={drawer} onMenu={() => setDrawer(true)} slotRef={setTitleSlot} />
          <main id="cms-main" tabIndex={-1} className="mx-auto w-full max-w-[96rem] px-5 pt-7 pb-20 outline-none sm:px-8 sm:pt-8 xl:px-10 xl:pt-10">
            <TitleSlotContext.Provider value={titleSlot}>{children}</TitleSlotContext.Provider>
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
