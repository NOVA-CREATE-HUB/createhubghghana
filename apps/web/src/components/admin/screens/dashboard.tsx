"use client";

import {
  CONTENT_TYPE_LABELS,
  SUBMISSION_TYPE_LABELS,
  SUBMISSION_TYPES,
  type AuditEntry,
  type ContentSummary,
  type ContentType,
  type DashboardResponse,
  type SubmissionType,
} from "@create/contract";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { contentApi, dashboardApi, mediaApi, submissionsApi } from "@/lib/api-client";
import { CONTENT_NAV_ORDER } from "../form/content-specs";
import { useSession } from "../session";
import { CmsIcon } from "../shell";
import { BtnLink, ErrorBlock, formatWhen, LoadingBlock, Node, PageTitle, Panel, StatusPill } from "../ui";
import { useResource } from "../use-resource";

type Dashboard = DashboardResponse & {
  submissions: DashboardResponse["submissions"] & { newByType?: Partial<Record<SubmissionType, number>> };
  partnersPendingApproval?: number;
  unverifiedTourStops?: number;
};

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function today(): string {
  return new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

function sumContent(data: Dashboard, pick: (c: Dashboard["content"][ContentType]) => number): number {
  return (Object.keys(data.content) as ContentType[]).reduce((sum, t) => sum + (data.content[t] ? pick(data.content[t]) : 0), 0);
}

/** A card's "See all" style link: teal ink, chevron, with an optional fuller name for screen readers. */
function CardLink({ href, children, label }: { href: string; children: ReactNode; label?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-1 rounded-mark text-step--1 font-semibold text-teal-ink no-underline hover:underline hover:underline-offset-4"
    >
      {children}
      {label ? <span className="sr-only"> {label}</span> : null}
      <CmsIcon name="chevron" className="size-4 -rotate-90" />
    </Link>
  );
}

// ---------- screen ----------

export function DashboardScreen() {
  const { user, can } = useSession();
  const fetchDashboard = useCallback(() => dashboardApi.get() as Promise<Dashboard>, []);
  const { data, error, reload: load } = useResource<Dashboard>(fetchDashboard);
  const fetchMedia = useCallback(() => mediaApi.list({ pageSize: 1 }).then((r) => r.total), []);
  const media = useResource<number>(fetchMedia);

  const firstName = user.name.split(" ")[0] || user.name;
  const showActivity = can("audit.read") || Boolean(data?.recentActivity.length);

  return (
    <>
      <PageTitle>Dashboard</PageTitle>
      <Greeting
        text={`${greeting()}, ${firstName}`}
        actions={
          can("content.edit") ? (
            <>
              <BtnLink href="/admin/content/post" className="max-sm:hidden">
                Add news post
              </BtnLink>
              <BtnLink href="/admin/media">Upload photos</BtnLink>
              {can("singleton.editHomepage") ? (
                <BtnLink href="/admin/homepage" variant="primary">
                  Edit homepage
                </BtnLink>
              ) : null}
            </>
          ) : (
            <BtnLink href="/admin/inbox">Open forms inbox</BtnLink>
          )
        }
      />
      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!data && !error ? <LoadingBlock /> : null}
      {data ? (
        <div className="flex flex-col gap-6">
          <StatCards data={data} mediaTotal={media.data} />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 min-[75rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <SubmissionsChartCard />
            <RecentlyUpdated />
            {showActivity ? <ActivityCard entries={data.recentActivity} canSeeAll={can("audit.read")} /> : <AttentionCard data={data} />}
            <FormsCard data={data} />
          </div>
          {showActivity ? <AttentionCard data={data} /> : null}
        </div>
      ) : null}
    </>
  );
}

function Greeting({ text, actions }: { text: string; actions: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between xl:gap-6">
      <div>
        <p className="font-display text-[1.75rem] leading-tight font-bold text-night sm:text-[2rem]">{text}</p>
        <p className="mt-1.5 text-[1rem] text-muted">{today()}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">{actions}</div>
    </div>
  );
}

// ---------- stat cards ----------

type Stat = { key: string; label: string; value: number | null; note: string; href?: string; icon: string; tint: string };

function StatCards({ data, mediaTotal }: { data: Dashboard; mediaTotal: number | null }) {
  const drafts = sumContent(data, (c) => c.draft);
  const changed = sumContent(data, (c) => c.changed);
  const stats: Stat[] = [
    {
      key: "new",
      label: "New submissions",
      value: data.submissions.new,
      note: `${data.submissions.total} in the inbox`,
      href: "/admin/inbox?status=new",
      icon: "inbox",
      tint: "bg-(--tint-gold) text-night",
    },
    {
      key: "live",
      label: "Live on the site",
      value: sumContent(data, (c) => c.published + c.changed),
      note: "published items",
      icon: "external",
      tint: "bg-(--tint-teal) text-teal-ink",
    },
    {
      key: "waiting",
      label: "Not live yet",
      value: drafts + changed,
      note: `${drafts} ${plural(drafts, "draft", "drafts")}, ${changed} ${plural(changed, "edit", "edits")} to publish`,
      icon: "page",
      tint: "bg-(--tint-night) text-night",
    },
    {
      key: "media",
      label: "Media files",
      value: mediaTotal,
      note: "in the library",
      href: "/admin/media",
      icon: "media",
      tint: "bg-(--tint-neutral) text-night",
    },
  ];
  return (
    <ul aria-label="Overview" className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-4">
      {stats.map((stat) => (
        <li key={stat.key}>
          <StatCard stat={stat} />
        </li>
      ))}
    </ul>
  );
}

function StatCard({ stat }: { stat: Stat }) {
  const body = (
    <>
      <span className="block text-step-0 font-semibold text-night sm:text-[1rem]">{stat.label}</span>
      <span className="mt-3 flex items-end justify-between gap-3">
        <span className="font-display text-[2.25rem] leading-none font-bold tracking-[-0.01em] text-night tabular-nums sm:text-[2.75rem]">
          {stat.value ?? "–"}
        </span>
        <span aria-hidden="true" className={cx("inline-flex size-11 shrink-0 items-center justify-center rounded-[12px]", stat.tint)}>
          <CmsIcon name={stat.icon} className="size-[1.375rem]" />
        </span>
      </span>
      <span className="mt-3 block text-step--1 text-muted">{stat.note}</span>
    </>
  );
  const card = "block h-full rounded-panel border border-line bg-surface p-5 shadow-[0_1px_3px_rgb(22_17_56/0.04)] sm:p-7";
  return stat.href ? (
    <Link href={stat.href} className={cx(card, "no-underline transition-colors hover:border-night/20")}>
      {body}
    </Link>
  ) : (
    <div className={card}>{body}</div>
  );
}

// ---------- submissions over time ----------

type Day = { key: string; date: Date; count: number };

function localKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function lastDays(n: number): Day[] {
  const days: Day[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push({ key: localKey(date), date, count: 0 });
  }
  return days;
}

/** Every submission received in the last `n` days, counted per local day (up to 500). */
async function submissionsPerDay(n: number): Promise<Day[]> {
  const days = lastDays(n);
  const byKey = new Map(days.map((d) => [d.key, d]));
  // The API filters by calendar date; ask from one day earlier so no time zone drops the first day.
  const from = localKey(new Date(days[0].date.getTime() - 86_400_000));
  for (let page = 1; page <= 5; page++) {
    const res = await submissionsApi.list({ from, page, pageSize: 100 });
    for (const s of res.items) {
      const day = byKey.get(localKey(new Date(s.createdAt)));
      if (day) day.count += 1;
    }
    if (page * res.pageSize >= res.total) break;
  }
  return days;
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function niceMax(value: number): number {
  if (value <= 4) return 4;
  const raw = value / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  return step * 4;
}

/** Monotone cubic curve through the points: smooth, and never dips below zero between days. */
function monotonePath(xs: number[], ys: number[]): string {
  const n = xs.length;
  if (n < 2) return "";
  const d = xs.slice(0, -1).map((x, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - x));
  const m = xs.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  });
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  let path = `M${xs[0]},${ys[0]}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (xs[i + 1] - xs[i]) / 3;
    path += `C${xs[i] + dx},${ys[i] + m[i] * dx},${xs[i + 1] - dx},${ys[i + 1] - m[i + 1] * dx},${xs[i + 1]},${ys[i + 1]}`;
  }
  return path;
}

const dayLong = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const countText = (n: number) => `${n} ${plural(n, "submission", "submissions")}`;

function SubmissionsChartCard() {
  const [range, setRange] = useState<7 | 30>(7);
  const fetchDays = useCallback(() => submissionsPerDay(range), [range]);
  const { data, error, reload } = useResource<Day[]>(fetchDays);
  const total = data?.reduce((sum, d) => sum + d.count, 0) ?? 0;
  const selectId = useId();
  return (
    <Panel
      title="Submissions"
      description={data ? `${countText(total)} through the site's forms in the last ${range} days.` : "Forms sent through the site, per day."}
      actions={
        <span className="relative">
          <label htmlFor={selectId} className="sr-only">
            Period
          </label>
          <select
            id={selectId}
            value={range}
            onChange={(e) => setRange(Number(e.target.value) === 30 ? 30 : 7)}
            className="h-10 appearance-none rounded-full border border-night/20 bg-surface pr-9 pl-4 text-step--1 font-semibold text-night hover:border-night/40"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
          <CmsIcon name="chevron" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
        </span>
      }
    >
      {error ? <ErrorBlock message={error} onRetry={reload} /> : null}
      {data ? <AreaChart days={data} range={range} /> : null}
      {!data && !error ? <div className="h-64" aria-hidden="true" /> : null}
    </Panel>
  );
}

const PAD = { top: 16, right: 12, bottom: 32, left: 36 };
const HEIGHT = 340;

function AreaChart({ days, range }: { days: Day[]; range: 7 | 30 }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...days.map((d) => d.count)));
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (days.length === 1 ? plotW / 2 : (i / (days.length - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const xs = days.map((_, i) => x(i));
  const ys = days.map((d) => y(d.count));
  const line = monotonePath(xs, ys);
  const area = line ? `${line}L${xs[xs.length - 1]},${y(0)}L${xs[0]},${y(0)}Z` : "";
  const ticks = [0, 1, 2, 3, 4].map((t) => (max / 4) * t);
  const every = range === 7 ? 1 : 5;

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - box.left - PAD.left) / (plotW || 1)) * (days.length - 1));
    setActive(Math.min(days.length - 1, Math.max(0, i)));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const last = days.length - 1;
    const current = active ?? last;
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[e.key];
    setActive(Math.min(last, Math.max(0, next)));
  };
  const peak = days.reduce((best, d) => (d.count > best.count ? d : best), days[0]);
  const shown = active === null ? null : days[active];

  return (
    <div>
      <div
        ref={ref}
        tabIndex={0}
        role="group"
        aria-label={`Submissions per day, last ${range} days. Busiest: ${dayLong(peak.date)} with ${countText(peak.count)}. Use the arrow keys to read each day.`}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        className="relative -mx-1 rounded-control px-1"
      >
        {width ? (
          <svg width={width} height={HEIGHT} className="block overflow-visible" onPointerMove={pick} onPointerLeave={() => setActive(null)} aria-hidden="true">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-line)" strokeDasharray={t === 0 ? undefined : "3 4"} />
                <text x={PAD.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[0.75rem] tabular-nums">
                  {Number.isInteger(t) ? t : t.toFixed(1)}
                </text>
              </g>
            ))}
            {days.map((d, i) =>
              i % every === 0 || i === days.length - 1 ? (
                <text key={d.key} x={xs[i]} y={HEIGHT - 8} textAnchor="middle" className="fill-muted text-[0.75rem]">
                  {range === 7 ? d.date.toLocaleDateString("en-GB", { weekday: "short" }) : d.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </text>
              ) : null,
            )}
            <path d={area} fill="var(--color-teal)" fillOpacity={0.12} />
            <path d={line} fill="none" stroke="var(--color-teal-ink)" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
            {shown && active !== null ? (
              <g>
                <line x1={xs[active]} x2={xs[active]} y1={PAD.top} y2={y(0)} stroke="var(--color-night)" strokeOpacity={0.35} strokeDasharray="3 3" />
                <circle cx={xs[active]} cy={ys[active]} r={5.5} fill="var(--color-sika)" stroke="var(--color-surface)" strokeWidth={2.5} />
              </g>
            ) : null}
          </svg>
        ) : (
          <div style={{ height: HEIGHT }} />
        )}
        {shown && active !== null ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-control bg-night px-3 py-1.5 text-center text-[0.8125rem] whitespace-nowrap text-surface shadow-float"
            style={{ left: xs[active], top: ys[active] - 12 }}
          >
            <span className="block font-semibold">{countText(shown.count)}</span>
            <span className="block text-on-night-muted">{dayLong(shown.date)}</span>
          </div>
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown ? `${dayLong(shown.date)}: ${countText(shown.count)}` : ""}
      </p>
      <table className="sr-only">
        <caption>Submissions per day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Submissions</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.key}>
              <th scope="row">{dayLong(d.date)}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- recently updated content ----------

const RECENT_TYPES: ContentType[] = ["programme", "event", "post", "story", "page", "resource"];

async function recentContent(): Promise<ContentSummary[]> {
  const lists = await Promise.allSettled(RECENT_TYPES.map((type) => contentApi.list(type, { sort: "updated_desc", pageSize: 4 })));
  return lists
    .flatMap((r) => (r.status === "fulfilled" ? r.value.items : []))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8);
}

function RecentlyUpdated() {
  const { data, error, reload } = useResource<ContentSummary[]>(recentContent);
  const [more, setMore] = useState(false);
  const listId = useId();
  const shownCount = more ? 8 : 4;
  const items = data?.slice(0, shownCount) ?? [];
  return (
    <Panel title="Recently updated" description="Pages and items edited most recently." flush>
      {error ? (
        <div className="px-6 sm:px-7">
          <ErrorBlock message={error} onRetry={reload} />
        </div>
      ) : null}
      {data && !data.length ? <p className="px-6 pb-4 text-step--1 text-muted sm:px-7">Nothing has been edited yet.</p> : null}
      <ul id={listId} className="flex flex-col">
        {items.map((item) => (
          <li key={`${item.type}-${item.id}`}>
            <Link
              href={`/admin/content/${item.type}/${item.id}`}
              className="flex items-center gap-4 px-6 py-3 text-night no-underline hover:bg-paper/70 sm:px-7"
            >
              <span aria-hidden="true" className="inline-flex size-14 shrink-0 items-center justify-center rounded-[12px] bg-(--cms-mint) text-teal-ink">
                <CmsIcon name={item.type} className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-step-0 leading-snug font-semibold">{item.title || "Untitled"}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] text-muted">
                  <StatusPill status={item.status} className="h-6 px-2.5 text-[0.75rem]" />
                  <span>
                    {CONTENT_TYPE_LABELS[item.type].singular}, {formatWhen(item.updatedAt).toLowerCase()}
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {data && data.length > 4 ? (
        <div className="px-6 pt-2 pb-2 sm:px-7">
          <button
            type="button"
            aria-expanded={more}
            aria-controls={listId}
            onClick={() => setMore(!more)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-1 text-step--1 font-semibold text-teal-ink hover:underline hover:underline-offset-4"
          >
            {more ? "Show less" : "Show more"}
            <CmsIcon name="chevron" className={cx("size-4 transition-transform", more ? "rotate-180" : "")} />
          </button>
        </div>
      ) : null}
    </Panel>
  );
}

// ---------- recent activity ----------

function areaOf(entry: AuditEntry): string {
  const kind = entry.action.split(".")[0];
  if (kind === "auth") return "Account";
  if (kind === "content" && entry.entityType in CONTENT_TYPE_LABELS) return CONTENT_TYPE_LABELS[entry.entityType as ContentType].singular;
  const names: Record<string, string> = { media: "Media", submission: "Inbox", singleton: "Site", user: "Users", settings: "Settings" };
  return names[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1);
}

function ActivityCard({ entries, canSeeAll }: { entries: AuditEntry[]; canSeeAll: boolean }) {
  return (
    <Panel
      title="Recent activity"
      description="Who changed what in the CMS."
      flush
      actions={canSeeAll ? <CardLink href="/admin/activity" label="activity">See all</CardLink> : undefined}
    >
      {entries.length ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-step--1">
            <thead>
              <tr className="text-[0.8125rem] text-muted">
                <th scope="col" className="py-2.5 pr-4 pl-6 font-medium sm:pl-7">
                  Change
                </th>
                <th scope="col" className="py-2.5 pr-6 pl-4 font-medium sm:pr-4">
                  When
                </th>
                <th scope="col" className="py-2.5 pr-6 pl-4 font-medium max-sm:hidden sm:pr-7">
                  Area
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.slice(0, 6).map((e) => (
                <tr key={e.id} className="border-t border-line">
                  <td className="max-w-0 py-3.5 pr-4 pl-6 sm:pl-7">
                    <span className="block truncate" title={`${e.actor?.name ?? "System"} ${lowerFirst(e.summary)}`}>
                      <span className="font-semibold">{e.actor?.name ?? "System"}</span> {lowerFirst(e.summary)}
                    </span>
                  </td>
                  <td className="w-[1%] py-3.5 pr-6 pl-4 whitespace-nowrap text-muted tabular-nums sm:pr-4">{formatWhen(e.at)}</td>
                  <td className="w-[1%] py-3.5 pr-6 pl-4 whitespace-nowrap max-sm:hidden sm:pr-7">
                    <span className="inline-flex h-7 items-center rounded-full bg-(--cms-quiet) px-3 text-[0.8125rem] font-semibold">{areaOf(e)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-6 pb-4 text-step--1 text-muted sm:px-7">No activity yet.</p>
      )}
    </Panel>
  );
}

// ---------- new submissions by form ----------

const RING = { size: 208, stroke: 10, gap: 6 };

function FormsCard({ data }: { data: Dashboard }) {
  const byType = data.submissions.newByType ?? {};
  const rows = SUBMISSION_TYPES.map((type) => ({ type, count: byType[type] ?? 0 }));
  const max = Math.max(1, ...rows.map((r) => r.count));
  const c = RING.size / 2;
  return (
    <Panel
      title="New by form"
      description="Waiting in the inbox, by the form they came from."
      actions={<CardLink href="/admin/inbox?status=new" label="new submissions">Open inbox</CardLink>}
    >
      {data.submissions.new ? (
        <div className="flex flex-col items-center gap-6 sm:flex-row min-[75rem]:flex-col 2xl:flex-row">
          <svg viewBox={`0 0 ${RING.size} ${RING.size}`} className="w-52 shrink-0" aria-hidden="true">
            {rows.map((row, i) => {
              const r = c - RING.stroke / 2 - i * (RING.stroke + RING.gap);
              const track = 2 * Math.PI * r * 0.75;
              const value = (row.count / max) * track;
              return (
                <g key={row.type} transform={`rotate(-90 ${c} ${c})`}>
                  <circle cx={c} cy={c} r={r} fill="none" stroke="var(--cms-quiet)" strokeWidth={RING.stroke} strokeDasharray={`${track} 999`} strokeLinecap="round" />
                  {row.count ? (
                    <circle cx={c} cy={c} r={r} fill="none" stroke="var(--color-teal)" strokeWidth={RING.stroke} strokeDasharray={`${value} 999`} strokeLinecap="round" />
                  ) : null}
                </g>
              );
            })}
            {rows.map((row, i) => {
              const r = c - RING.stroke / 2 - i * (RING.stroke + RING.gap);
              return (
                <text key={row.type} x={c - 6} y={c - r} dy="0.34em" textAnchor="end" className="fill-night text-[0.625rem] font-semibold tabular-nums">
                  {row.count}
                </text>
              );
            })}
          </svg>
          <ol className="flex w-full flex-col gap-2 text-step--1" aria-label="New submissions by form, outer ring first">
            {rows.map((row, i) => (
              <li key={row.type} className="flex items-center gap-3">
                <span aria-hidden="true" className="w-4 shrink-0 text-right text-[0.75rem] text-muted tabular-nums">
                  {i + 1}
                </span>
                <Link href={`/admin/inbox?type=${row.type}&status=new`} className="min-w-0 flex-1 truncate text-night no-underline hover:underline hover:underline-offset-4">
                  {SUBMISSION_TYPE_LABELS[row.type]}
                </Link>
                <span className="font-semibold tabular-nums">{row.count}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-step--1 text-teal-ink">
          <Node /> The inbox is clear.
        </p>
      )}
    </Panel>
  );
}

// ---------- needs attention ----------

type Attention = { key: string; count: number; label: string; href: string; action: string };

function attentionItems(data: Dashboard): Attention[] {
  const changed = CONTENT_NAV_ORDER.filter((type) => (data.content[type]?.changed ?? 0) > 0).map((type) => {
    const count = data.content[type]?.changed ?? 0;
    const names = CONTENT_TYPE_LABELS[type];
    return {
      key: `changed-${type}`,
      count,
      label: `${plural(count, names.singular, names.plural).toLowerCase()} with unpublished changes`,
      href: `/admin/content/${type}?status=changed`,
      action: "Review",
    };
  });
  const checks: Attention[] = [
    { key: "stats", count: data.unverifiedStats ?? 0, label: "impact figures to verify", href: "/admin/content/impact_stat", action: "Check sources" },
    { key: "stops", count: data.unverifiedTourStops ?? 0, label: "tour stops to verify", href: "/admin/content/tour_stop", action: "Check" },
    { key: "partners", count: data.partnersPendingApproval ?? 0, label: "partner logos to approve", href: "/admin/content/partner", action: "Review" },
  ];
  return [...changed, ...checks.filter((c) => c.count > 0)];
}

function AttentionCard({ data }: { data: Dashboard }) {
  const items = attentionItems(data);
  if (!items.length) return null;
  return (
    <Panel title="Needs attention" description="Checks to finish before these go live." flush>
      <ul className="grid border-t border-line sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <li key={item.key} className="flex items-start gap-4 border-line px-6 py-5 max-sm:border-t max-sm:first:border-t-0 sm:px-7">
            <span className="inline-flex h-11 min-w-12 shrink-0 items-center justify-center rounded-[12px] bg-(--tint-gold) px-2 font-display text-[1.375rem] font-bold text-night tabular-nums">
              {item.count}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-step-0">{item.label}</span>
              <span className="mt-1 block">
                <CardLink href={item.href} label={item.label}>
                  {item.action}
                </CardLink>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function lowerFirst(text: string): string {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}
