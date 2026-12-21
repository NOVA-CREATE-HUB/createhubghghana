"use client";

import {
  SUBMISSION_STATUS_LABELS,
  SUBMISSION_STATUSES,
  SUBMISSION_TYPE_LABELS,
  SUBMISSION_TYPES,
  type SubmissionStatus,
  type SubmissionSummary,
  type SubmissionType,
} from "@create/contract";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cx } from "@/components/ui/cx";
import { messageOf, submissionsApi, type SubmissionFilters } from "@/lib/api-client";
import { SelectInput, TextInput } from "../fields";
import { ReferenceField } from "../reference-picker";
import { useSession, WHY_NOT } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, Chip, EmptyState, ErrorBlock, formatWhen, LoadingBlock, Node, PageHeader, Pagination, SampleChip } from "../ui";

const PAGE_SIZE = 25;

const STATUS_TONE: Record<SubmissionStatus, "plain" | "good" | "warn"> = {
  new: "warn",
  in_review: "plain",
  accepted: "good",
  declined: "plain",
  archived: "plain",
};

export function SubmissionStatusChip({ status }: { status: SubmissionStatus }) {
  return <Chip tone={STATUS_TONE[status]}>{SUBMISSION_STATUS_LABELS[status]}</Chip>;
}

type Filters = SubmissionFilters & { page: number };

function filtersFrom(search: URLSearchParams): Filters {
  const get = (k: string) => search.get(k) || undefined;
  return {
    type: get("type") as SubmissionType | undefined,
    status: get("status") as SubmissionStatus | undefined,
    from: get("from"),
    to: get("to"),
    q: get("q"),
    programmeId: get("programmeId"),
    eventId: get("eventId"),
    page: Number(search.get("page") ?? "1") || 1,
  };
}

function useFilters() {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = filtersFrom(search);
  const set = useCallback(
    (patch: Record<string, string | null | undefined>) => {
      const next = new URLSearchParams(search.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      if (!("page" in patch)) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [search, router, pathname],
  );
  return { filters, set, key: search.toString() };
}

export function InboxScreen() {
  const { can } = useSession();
  const toast = useToast();
  const { filters, set, key } = useFilters();
  const [q, setQ] = useState(filters.q ?? "");
  const [exporting, setExporting] = useState(false);
  const [showMore, setShowMore] = useState(Boolean(filters.from || filters.to || filters.programmeId || filters.eventId));

  useEffect(() => {
    if (q === (filters.q ?? "")) return;
    const t = setTimeout(() => set({ q }), 300);
    return () => clearTimeout(t);
  }, [q, filters.q, set]);

  const fetchList = useCallback(() => submissionsApi.list({ ...filtersFrom(new URLSearchParams(key)), pageSize: PAGE_SIZE }), [key]);
  const { data, error, reload: load } = useResource(fetchList);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { type, status, from, to, q: query, programmeId, eventId } = filters;
      const name = await submissionsApi.exportCsv({ type, status, from, to, q: query, programmeId, eventId });
      toast.success(`Exported ${name}`);
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setExporting(false);
    }
  };

  const canExport = can("submissions.export");

  return (
    <>
      <PageHeader
        title="Forms inbox"
        description="Everything people send through the site's forms: applications, registrations and enquiries."
        actions={
          <div className="flex flex-col items-end gap-1">
            <Btn
              variant="primary"
              onClick={() => (canExport ? void exportCsv() : undefined)}
              aria-disabled={canExport ? undefined : true}
              aria-describedby={canExport ? undefined : "export-why"}
              loading={exporting}
            >
              Export CSV
            </Btn>
            <p id="export-why" className="max-w-xs text-right text-step--1 text-muted">
              {canExport ? "Exports the submissions that match your filters." : WHY_NOT.export}
            </p>
          </div>
        }
      />

      <TypeTabs current={filters.type ?? ""} onChoose={(type) => set({ type: type || null })} />

      <div className="mb-3 grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-end">
        <TextInput label="Search" type="search" value={q} onValue={setQ} placeholder="Name, email, school or organisation" />
        <SelectInput
          label="Status"
          value={filters.status ?? ""}
          onValue={(v) => set({ status: v || null })}
          options={SUBMISSION_STATUSES.map((s) => statusOption(s, data?.counts))}
          emptyLabel="Any status"
        />
        <Btn onClick={() => setShowMore((s) => !s)} aria-expanded={showMore}>
          {showMore ? "Fewer filters" : "More filters"}
        </Btn>
      </div>
      {showMore ? (
        <div className="mb-4 grid gap-3 border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextInput label="Received from" type="date" value={filters.from ?? ""} onValue={(v) => set({ from: v })} />
          <TextInput label="Received to" type="date" value={filters.to ?? ""} onValue={(v) => set({ to: v })} />
          <ReferenceField label="Programme" refType="programme" value={filters.programmeId ?? null} onValue={(v) => set({ programmeId: v })} emptyLabel="Any programme" />
          <ReferenceField label="Event" refType="event" value={filters.eventId ?? null} onValue={(v) => set({ eventId: v })} emptyLabel="Any event" />
        </div>
      ) : null}

      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!data && !error ? <LoadingBlock /> : null}
      {data ? <InboxResults data={data} page={filters.page} onPage={(p) => set({ page: String(p) })} /> : null}
    </>
  );
}

function InboxResults({ data, page, onPage }: { data: { items: SubmissionSummary[]; total: number; counts: Partial<Record<SubmissionStatus, number>> }; page: number; onPage: (page: number) => void }) {
  return (
    <>
      <p className="mb-2 text-step--1 text-muted" aria-live="polite">
        {data.total} submission{data.total === 1 ? "" : "s"}
        {data.counts.new ? ` · ${data.counts.new} new` : ""}
      </p>
      {data.items.length === 0 ? (
        <EmptyState title="No submissions match">
          When someone fills in a form on the site, it appears here. Try clearing the filters.
        </EmptyState>
      ) : (
        <SubmissionList items={data.items} />
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={onPage} />
    </>
  );
}

const TABS: { value: SubmissionType | ""; label: string }[] = [
  { value: "", label: "All forms" },
  ...SUBMISSION_TYPES.map((t) => ({ value: t, label: SUBMISSION_TYPE_LABELS[t] })),
];

function statusOption(status: SubmissionStatus, counts?: Partial<Record<SubmissionStatus, number>>) {
  const count = counts?.[status];
  const suffix = count === undefined ? "" : ` (${count})`;
  return { value: status, label: SUBMISSION_STATUS_LABELS[status] + suffix };
}

function TypeTabs({ current, onChoose }: { current: string; onChoose: (type: SubmissionType | "") => void }) {
  return (
      <nav aria-label="Form types" className="-mx-1 mb-4 overflow-x-auto">
        <ul className="flex min-w-max gap-1 border-b border-line px-1">
          {TABS.map((tab) => {
            const active = current === tab.value;
            return (
              <li key={tab.value || "all"}>
                <button
                  type="button"
                  onClick={() => onChoose(tab.value)}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "-mb-px min-h-11 border-b-[3px] px-3 py-2 text-step--1 font-semibold whitespace-nowrap",
                    active ? "border-night text-night" : "border-transparent text-muted hover:text-night",
                  )}
                >
                  {tab.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
  );
}

function SubmissionList({ items }: { items: SubmissionSummary[] }) {
  return (
    <ul className="flex flex-col border border-line bg-surface">
      {items.map((s) => {
        const isNew = s.status === "new";
        const about = s.programme?.title ?? s.event?.title;
        return (
          <li key={s.id} className="border-b border-line last:border-b-0">
            <Link
              href={`/admin/inbox/${s.id}`}
              className="grid gap-1 px-4 py-3 no-underline hover:bg-paper md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center md:gap-4"
            >
              <span className="flex min-w-0 items-start gap-2.5">
                <Node filled={isNew} className={cx("mt-2", isNew ? "text-teal-ink" : "text-control")} />
                <span className="min-w-0">
                  <span className={cx("block truncate", isNew ? "font-bold" : "font-semibold")}>
                    {s.name || "No name given"}
                    {isNew ? <span className="sr-only"> (new)</span> : null}
                  </span>
                  <span className="block truncate text-step--1 text-muted">{s.email}</span>
                </span>
              </span>
              <span className="pl-5 text-step--1 md:pl-0">
                {SUBMISSION_TYPE_LABELS[s.type]}
                {about ? <span className="block truncate text-muted">{about}</span> : null}
              </span>
              <span className="pl-5 text-step--1 text-muted md:pl-0">
                {formatWhen(s.createdAt)}
                {s.region ? ` · ${s.region}` : ""}
              </span>
              <span className="flex flex-wrap gap-1.5 pl-5 md:justify-end md:pl-0">
                <SubmissionStatusChip status={s.status} />
                {s.isDemo ? <SampleChip /> : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
