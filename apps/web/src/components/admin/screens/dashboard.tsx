"use client";

import {
  CONTENT_TYPE_LABELS,
  SUBMISSION_TYPE_LABELS,
  SUBMISSION_TYPES,
  type AuditEntry,
  type ContentType,
  type DashboardResponse,
  type SubmissionType,
} from "@create/contract";
import Link from "next/link";
import { useCallback } from "react";
import { dashboardApi } from "@/lib/api-client";
import { useResource } from "../use-resource";
import { CONTENT_NAV_ORDER } from "../form/content-specs";
import { useSession } from "../session";
import { BtnLink, ErrorBlock, formatWhen, LoadingBlock, Node, PageHeader, Panel } from "../ui";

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

type Attention = { key: string; count: number; label: string; href: string; action: string };

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

function submissionItems(data: Dashboard): Attention[] {
  const byType = data.submissions.newByType;
  if (!byType) {
    return data.submissions.new
      ? [{ key: "sub", count: data.submissions.new, label: "new form submissions", href: "/admin/inbox?status=new", action: "Open inbox" }]
      : [];
  }
  return SUBMISSION_TYPES.filter((type) => (byType[type] ?? 0) > 0).map((type) => {
    const count = byType[type] ?? 0;
    const name = SUBMISSION_TYPE_LABELS[type].toLowerCase();
    return {
      key: `sub-${type}`,
      count,
      label: "new " + plural(count, name, name.endsWith("y") ? name.slice(0, -1) + "ies" : name + "s"),
      href: `/admin/inbox?type=${type}&status=new`,
      action: "Open inbox",
    };
  });
}

function changedItems(data: Dashboard): Attention[] {
  return CONTENT_NAV_ORDER.filter((type) => (data.content[type]?.changed ?? 0) > 0).map((type) => {
    const count = data.content[type]?.changed ?? 0;
    const names = CONTENT_TYPE_LABELS[type];
    return {
      key: `changed-${type}`,
      count,
      label: `${plural(count, names.singular, names.plural).toLowerCase()} with changes not yet published`,
      href: `/admin/content/${type}?status=changed`,
      action: "Review",
    };
  });
}

function verificationItems(data: Dashboard): Attention[] {
  const candidates: Attention[] = [
    { key: "stats", count: data.unverifiedStats ?? 0, label: "impact figures waiting to be verified", href: "/admin/content/impact_stat", action: "Check sources" },
    { key: "stops", count: data.unverifiedTourStops ?? 0, label: "tour stops waiting to be verified", href: "/admin/content/tour_stop", action: "Check" },
    { key: "partners", count: data.partnersPendingApproval ?? 0, label: "partners waiting for logo approval", href: "/admin/content/partner", action: "Review" },
  ];
  return candidates.filter((c) => c.count > 0);
}

function attentionItems(data: Dashboard): Attention[] {
  return [...submissionItems(data), ...changedItems(data), ...verificationItems(data)];
}

function draftsTotal(data: Dashboard): number {
  return (Object.keys(data.content) as ContentType[]).reduce((sum, t) => sum + (data.content[t]?.draft ?? 0), 0);
}

export function DashboardScreen() {
  const { user, can } = useSession();
  const fetchDashboard = useCallback(() => dashboardApi.get() as Promise<Dashboard>, []);
  const { data, error, reload: load } = useResource<Dashboard>(fetchDashboard);

  const firstName = user.name.split(" ")[0] || user.name;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        description="What needs your attention, and shortcuts to the things people change most."
        actions={
          <a href="/" target="_blank" rel="noreferrer" className="font-semibold text-teal-ink underline underline-offset-2">
            View live site<span className="sr-only"> (opens in a new tab)</span>
          </a>
        }
      />
      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!data && !error ? <LoadingBlock /> : null}
      {data ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex flex-col gap-6">
            <AttentionPanel data={data} />
            <Panel title="Quick actions">
              <div className="flex flex-wrap gap-2">
                {can("singleton.editHomepage") ? (
                  <BtnLink href="/admin/homepage" variant="primary">
                    Edit homepage
                  </BtnLink>
                ) : null}
                {can("content.edit") ? (
                  <>
                    <BtnLink href="/admin/content/post">Add news post</BtnLink>
                    <BtnLink href="/admin/content/event">Add event</BtnLink>
                    <BtnLink href="/admin/media">Upload photos</BtnLink>
                  </>
                ) : null}
                <BtnLink href="/admin/inbox">Open forms inbox</BtnLink>
              </div>
              {can("content.edit") ? (
                <p className="mt-3 text-step--1 text-muted">
                  To add a post or event, open the list and choose “New”. It starts as a draft until you publish.
                </p>
              ) : null}
            </Panel>
            <ContentOverview data={data} />
          </div>
          <div className="flex flex-col gap-6">
            <Panel title="Latest form submissions" actions={<Link href="/admin/inbox" className="text-step--1 text-teal-ink underline underline-offset-2">All submissions</Link>}>
              {data.recentSubmissions.length ? (
                <ul className="flex flex-col divide-y divide-line">
                  {data.recentSubmissions.slice(0, 6).map((s) => (
                    <li key={s.id} className="py-2">
                      <Link href={`/admin/inbox/${s.id}`} className="flex items-start gap-2 no-underline hover:underline">
                        <Node filled={s.status === "new"} className="mt-2 text-teal-ink" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{s.name || s.email || "No name given"}</span>
                          <span className="block text-step--1 text-muted">
                            {SUBMISSION_TYPE_LABELS[s.type]} · {formatWhen(s.createdAt)}
                            {s.status === "new" ? " · New" : ""}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">No submissions yet. Forms on the site send them here.</p>
              )}
            </Panel>
            <ActivityPanel entries={data.recentActivity} canSeeAll={can("audit.read")} />
          </div>
        </div>
      ) : null}
    </>
  );
}

function AttentionPanel({ data }: { data: Dashboard }) {
  const items = attentionItems(data);
  const drafts = draftsTotal(data);
  return (
    <Panel title="Needs attention">
      {items.length ? (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((item) => (
            <li key={item.key} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="min-w-[2.5rem] font-display text-[1.75rem] leading-none font-bold tabular-nums">{item.count}</span>
              <span className="min-w-0 flex-1">{item.label}</span>
              <Link href={item.href} className="text-step--1 font-semibold text-teal-ink underline underline-offset-2">
                {item.action}
                <span className="sr-only">: {item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-teal-ink">
          <Node /> Nothing is waiting. Everything published is up to date.
        </p>
      )}
      {drafts ? (
        <p className="mt-3 text-step--1 text-muted">
          {drafts} draft{drafts === 1 ? " has" : "s have"} never been published.
        </p>
      ) : null}
    </Panel>
  );
}

function ContentOverview({ data }: { data: Dashboard }) {
  return (
    <Panel title="Content on the site">
      <ul className="grid gap-x-6 sm:grid-cols-2">
        {CONTENT_NAV_ORDER.map((type) => {
          const c = data.content[type];
          if (!c) return null;
          const live = c.published + c.changed;
          return (
            <li key={type} className="flex items-baseline justify-between gap-3 border-b border-line py-2">
              <Link href={`/admin/content/${type}`} className="font-semibold underline decoration-line underline-offset-4 hover:decoration-night">
                {CONTENT_TYPE_LABELS[type].plural}
              </Link>
              <span className="text-step--1 text-muted tabular-nums">
                {live} live{c.draft ? ` · ${c.draft} draft` : ""}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function ActivityPanel({ entries, canSeeAll }: { entries: AuditEntry[]; canSeeAll: boolean }) {
  return (
    <Panel
      title="Recent activity"
      actions={canSeeAll ? <Link href="/admin/activity" className="text-step--1 text-teal-ink underline underline-offset-2">Full activity log</Link> : undefined}
    >
      {entries.length ? (
        <ul className="flex flex-col gap-2.5">
          {entries.slice(0, 8).map((e) => (
            <li key={e.id} className="text-step--1">
              <span className="font-semibold">{e.actor?.name ?? "System"}</span> {lowerFirst(e.summary)}
              <span className="block text-muted">{formatWhen(e.at)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-step--1 text-muted">
          {canSeeAll ? "No activity yet." : "The activity log is available to editors and admins."}
        </p>
      )}
    </Panel>
  );
}

export function lowerFirst(text: string): string {
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}
