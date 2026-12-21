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
import { useCallback, useEffect, useId, useState } from "react";
import { cx } from "@/components/ui/cx";
import { messageOf, submissionsApi, type SubmissionFilters } from "@/lib/api-client";
import { useContentOptions } from "../reference-picker";
import { useSession, WHY_NOT } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, ErrorBlock, formatDateTime, formatWhen, LoadingBlock, PageHeader, Pagination, SampleChip } from "../ui";
import { CARD, CardHeader, Chevron, controlBase, FilterChips, IconTile, MiniSelect, Pill, SearchBox, type PillTone, type TileTone } from "./list-kit";

const PAGE_SIZE = 25;

const STATUS_TONE: Record<SubmissionStatus, PillTone> = {
  new: "teal",
  in_review: "gold",
  accepted: "solid",
  declined: "outline",
  archived: "muted",
};

export function SubmissionStatusChip({ status }: { status: SubmissionStatus }) {
  return (
    <Pill tone={STATUS_TONE[status]} dot={status === "new" || status === "in_review"}>
      {SUBMISSION_STATUS_LABELS[status]}
    </Pill>
  );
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
  const extraCount = [filters.from, filters.to, filters.programmeId, filters.eventId].filter(Boolean).length;
  const [showMore, setShowMore] = useState(extraCount > 0);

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
  const filtered = Boolean(filters.type || filters.status || filters.q || extraCount);

  return (
    <>
      <PageHeader
        title="Forms inbox"
        description="Applications, registrations and enquiries sent through the site."
        actions={
          <div className="flex items-center gap-3">
            {canExport ? null : (
              <p id="export-why" className="max-w-60 text-right text-[14px] leading-snug text-muted">
                {WHY_NOT.export}
              </p>
            )}
            <Btn
            variant="secondary"
            onClick={() => (canExport ? void exportCsv() : undefined)}
              aria-disabled={canExport ? undefined : true}
              aria-describedby={canExport ? undefined : "export-why"}
              title={canExport ? "Downloads the submissions that match your filters" : undefined}
              loading={exporting}
            >
              {exporting ? null : <DownloadIcon />}
              Export CSV
            </Btn>
          </div>
        }
      />

      <section aria-labelledby="submissions-title" className={cx(CARD, "overflow-hidden")}>
        <InboxFilterBar
          q={q}
          onQ={setQ}
          filters={filters}
          set={set}
          counts={data?.counts}
          total={data?.total}
          showMore={showMore}
          onToggleMore={() => setShowMore((v) => !v)}
          extraCount={extraCount}
        />

        {error ? (
          <div className="px-5 sm:px-7">
            <ErrorBlock message={error} onRetry={load} />
          </div>
        ) : null}
        {!data && !error ? (
          <div className="px-5 sm:px-7">
            <LoadingBlock />
          </div>
        ) : null}
        {data ? (
          <InboxResults
            data={data}
            page={filters.page}
            onPage={(p) => set({ page: String(p) })}
            onClear={
              filtered
                ? () => {
                    setQ("");
                    set({ type: null, status: null, q: null, from: null, to: null, programmeId: null, eventId: null });
                  }
                : undefined
            }
          />
        ) : null}
      </section>
    </>
  );
}

function InboxFilterBar({
  q,
  onQ,
  filters,
  set,
  counts,
  total,
  showMore,
  onToggleMore,
  extraCount,
}: {
  q: string;
  onQ: (q: string) => void;
  filters: Filters;
  set: (patch: Record<string, string | null | undefined>) => void;
  counts?: Partial<Record<SubmissionStatus, number>>;
  total?: number;
  showMore: boolean;
  onToggleMore: () => void;
  extraCount: number;
}) {
  const panelId = useId();
  const all = counts ? SUBMISSION_STATUSES.reduce((sum, s) => sum + (counts[s] ?? 0), 0) : undefined;
  return (
    <>
      <CardHeader
        id="submissions-title"
        title={filters.type ? SUBMISSION_TYPE_LABELS[filters.type] : "All submissions"}
        count={total}
        actions={
          <>
            <SearchBox value={q} onValue={onQ} placeholder="Search name, email, school…" className="w-full sm:w-72" />
            <button
              type="button"
              onClick={onToggleMore}
              aria-expanded={showMore}
              aria-controls={panelId}
              className={cx(
                "inline-flex h-11 shrink-0 items-center gap-2 rounded-[10px] border px-4 text-[15px] font-medium transition-colors duration-(--dur-feedback)",
                showMore || extraCount ? "border-teal-ink bg-[#E3F2EE] text-teal-ink" : "border-[#D6D2C6] bg-surface text-night hover:border-night",
              )}
            >
              More filters
              {extraCount ? <span className="font-semibold tabular-nums">({extraCount})</span> : null}
              <Chevron open={showMore} />
            </button>
          </>
        }
      />

      <TypeTabs current={filters.type ?? ""} onChoose={(type) => set({ type: type || null })} />

      <div className="px-5 py-4 sm:px-7">
        <FilterChips<SubmissionStatus | "">
          label="Status"
          value={filters.status ?? ""}
          onValue={(v) => set({ status: v || null })}
          options={[
            { value: "", label: "All", count: all },
            ...SUBMISSION_STATUSES.map((s) => ({ value: s, label: SUBMISSION_STATUS_LABELS[s], count: counts?.[s] })),
          ]}
          scroll
        />
      </div>

      {showMore ? (
        <div
          id={panelId}
          className="mx-5 mb-4 grid gap-4 rounded-[12px] bg-[#FAF9F5] p-5 sm:mx-7 sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(0,1fr))_auto] xl:items-end"
        >
          <DateField label="Received from" value={filters.from ?? ""} onValue={(v) => set({ from: v })} />
          <DateField label="Received to" value={filters.to ?? ""} onValue={(v) => set({ to: v })} />
          <RefSelect label="Programme" refType="programme" value={filters.programmeId ?? ""} onValue={(v) => set({ programmeId: v })} emptyLabel="Any programme" />
          <RefSelect label="Event" refType="event" value={filters.eventId ?? ""} onValue={(v) => set({ eventId: v })} emptyLabel="Any event" />
          {extraCount ? (
            <button
              type="button"
              onClick={() => set({ from: null, to: null, programmeId: null, eventId: null })}
              className="h-11 justify-self-start rounded-[10px] px-3 text-[15px] font-semibold text-teal-ink underline underline-offset-2"
            >
              Clear these
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

const TYPE_TONE: Record<SubmissionType, TileTone> = {
  school_interest: "mint",
  student_application: "mint",
  volunteer: "gold",
  partnership: "stone",
  event_registration: "gold",
  contact: "stone",
};

/** Small line icon for each form, shown in a tinted tile at the start of the row. */
function TypeIcon({ type }: { type: SubmissionType }) {
  const paths: Record<SubmissionType, string> = {
    school_interest: "M3 9.5 10 5l7 4.5M5 9v6.5h10V9M8.5 15.5v-3.5h3v3.5",
    student_application: "M2.5 8 10 4.5 17.5 8 10 11.5zM5.5 9.5v3.25c1.25 1.25 2.75 1.75 4.5 1.75s3.25-.5 4.5-1.75V9.5M17.5 8v4",
    volunteer: "M10 16s-6-3.6-6-8a3.25 3.25 0 0 1 6-1.75A3.25 3.25 0 0 1 16 8c0 4.4-6 8-6 8z",
    partnership: "M7.5 13.5a3.5 3.5 0 1 1 0-7M12.5 6.5a3.5 3.5 0 1 1 0 7M7 10h6",
    event_registration: "M4 6h12v10H4zM4 9h12M7.5 4v3M12.5 4v3",
    contact: "M3.5 5.5h13v9h-13zM3.5 6l6.5 5 6.5-5",
  };
  return (
    <svg viewBox="0 0 20 20" className="size-5">
      <path d={paths[type]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
      <path d="M8 2.5v7.5M4.75 7 8 10.25 11.25 7M3 13h10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DateField({ label, value, onValue }: { label: string; value: string; onValue: (value: string) => void }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
    <label htmlFor={id} className="text-[14px] font-semibold">
        {label}
      </label>
      <input id={id} type="date" value={value} onChange={(e) => onValue(e.target.value)} className={cx(controlBase, "px-4")} />
    </div>
  );
}

function RefSelect({
  label,
  refType,
  value,
  onValue,
  emptyLabel,
}: {
  label: string;
  refType: "programme" | "event";
  value: string;
  onValue: (value: string) => void;
  emptyLabel: string;
}) {
  const items = useContentOptions(refType);
  const options = (items ?? []).map((i) => ({ value: i.id, label: i.title }));
  if (value && items && !items.some((i) => i.id === value)) options.unshift({ value, label: "Item no longer exists" });
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
    <span aria-hidden="true" className="text-[14px] font-semibold">
        {label}
      </span>
      <MiniSelect label={label} value={value} onValue={onValue} options={options} emptyLabel={items ? emptyLabel : "Loading…"} />
    </div>
  );
}

type InboxData = { items: SubmissionSummary[]; total: number; counts: Partial<Record<SubmissionStatus, number>> };

function InboxResults({ data, page, onPage, onClear }: { data: InboxData; page: number; onPage: (page: number) => void; onClear?: () => void }) {
  return (
    <>
      {data.items.length === 0 ? (
        <div className="flex flex-wrap items-center gap-4 px-5 pt-4 pb-10 text-[15px] sm:px-7">
          <p className="text-muted">{onClear ? "No submissions match these filters." : "No form submissions yet."}</p>
          {onClear ? (
            <Btn variant="secondary" onClick={onClear}>
              Clear filters
            </Btn>
          ) : null}
        </div>
      ) : (
        <SubmissionList items={data.items} />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E1D8] px-5 py-5 text-[14px] text-muted sm:px-7">
        <p aria-live="polite">
          {data.total} submission{data.total === 1 ? "" : "s"}
        </p>
        <div className="min-w-0 [&>nav]:mt-0">
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={onPage} />
        </div>
      </div>
    </>
  );
}

const TABS: { value: SubmissionType | ""; label: string }[] = [
  { value: "", label: "All forms" },
  ...SUBMISSION_TYPES.map((t) => ({ value: t, label: SUBMISSION_TYPE_LABELS[t] })),
];

function TypeTabs({ current, onChoose }: { current: string; onChoose: (type: SubmissionType | "") => void }) {
  return (
    <nav aria-label="Form types" className="overflow-x-auto border-b border-[#E4E1D8]">
      <ul className="flex min-w-max gap-1 px-2 sm:px-4">
        {TABS.map((tab) => {
          const active = current === tab.value;
          return (
            <li key={tab.value || "all"}>
              <button
                type="button"
                onClick={() => onChoose(tab.value)}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "relative h-14 px-3 text-[15px] font-semibold whitespace-nowrap focus-visible:outline-offset-[-3px]",
                  "after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full",
                  active ? "text-night after:bg-teal" : "text-muted after:bg-transparent hover:text-night",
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

const ROW_GRID = "lg:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_8.5rem_8.5rem] xl:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_10rem_9rem]";

function SubmissionList({ items }: { items: SubmissionSummary[] }) {
  return (
    <>
      <div aria-hidden="true" className={cx("mx-5 hidden gap-6 sm:mx-7 border-b border-[#E4E1D8] py-3 text-[14px] text-muted lg:grid", ROW_GRID)}>
        <span className="pl-14">From</span>
        <span>Form</span>
        <span>Received</span>
        <span className="text-right">Status</span>
      </div>
      <ul className="px-5 pb-2 sm:px-7">
        {items.map((s) => {
          const isNew = s.status === "new";
          const about = s.programme?.title ?? s.event?.title;
          return (
            <li key={s.id} className="border-b border-[#EFEDE6] last:border-b-0">
              <Link
                href={`/admin/inbox/${s.id}`}
                className={cx(
                  "-mx-3 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 gap-y-1 rounded-[12px] px-3 py-4 text-night no-underline lg:min-h-[68px] lg:items-center lg:py-3",
                  "transition-colors duration-(--dur-feedback) hover:bg-[#F8F7F2] focus-visible:outline-offset-[-2px]",
                  ROW_GRID,
                )}
              >
                <span className="flex min-w-0 items-center gap-4">
                  <IconTile tone={TYPE_TONE[s.type]} badge={isNew}>
                    <TypeIcon type={s.type} />
                  </IconTile>
                  <span className="flex min-w-0 flex-col">
                    <span className={cx("truncate text-[15px]", isNew ? "font-bold" : "font-medium")}>
                      {s.name || "No name given"}
                      {isNew ? <span className="sr-only"> (new)</span> : null}
                    </span>
                    <span className="truncate text-[14px] text-muted">{s.email}</span>
                  </span>
                </span>
                <span className="flex items-center justify-end gap-2 lg:order-4">
                  {s.isDemo ? <SampleChip className="hidden xl:inline-flex" /> : null}
                  <SubmissionStatusChip status={s.status} />
                </span>
                <span className="flex min-w-0 flex-col pl-14 lg:order-2 lg:pl-0">
                  <span className="truncate text-[14px] text-muted lg:text-[15px] lg:text-night">{SUBMISSION_TYPE_LABELS[s.type]}</span>
                  {about ? <span className="hidden truncate text-[14px] text-muted lg:block">{about}</span> : null}
                </span>
                <span
                  className="self-end text-right text-[14px] whitespace-nowrap text-muted tabular-nums lg:order-3 lg:self-center lg:text-left lg:text-[15px] lg:text-night"
                  title={formatDateTime(s.createdAt)}
                >
                  {formatWhen(s.createdAt)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
