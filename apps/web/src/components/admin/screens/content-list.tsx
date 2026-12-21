"use client";

import {
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
  ORDERABLE_TYPES,
  slugify,
  type ContentStatus,
  type ContentSummary,
  type ContentType,
} from "@create/contract";
import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { ApiClientError, contentApi, messageOf, type ContentListParams } from "@/lib/api-client";
import { Dialog } from "../dialog";
import { SITE_HOST } from "../editor/editor-layout";
import { TextInput, Toggle } from "../fields";
import { CONTENT_CONFIG } from "../form/content-specs";
import { invalidateRefs } from "../reference-picker";
import { useResource } from "../use-resource";
import { useSession } from "../session";
import { CARD } from "../editor/sections";
import { useToast } from "../toast";
import {
  Btn,
  Chip,
  EmptyState,
  ErrorBlock,
  formatWhen,
  LoadingBlock,
  PageHeader,
  Pagination,
  SampleChip,
  STATUS_OPTIONS,
  StatusPill,
} from "../ui";

export function isContentType(value: string): value is ContentType {
  return (CONTENT_TYPES as readonly string[]).includes(value);
}

export function NotFoundType() {
  return <ErrorBlock message="There's no content type at this address. Choose one from the menu." />;
}

const PAGE_SIZE = 25;
const DEMO_FILTER: Record<string, "true" | "false" | undefined> = { sample: "true", real: "false" };
const SORTS = [
  { value: "updated_desc", label: "Recently edited" },
  { value: "title_asc", label: "Title A–Z" },
  { value: "published_desc", label: "Recently published" },
  { value: "manual", label: "Order on the site" },
] as const;

function FlagChips({ item }: { item: ContentSummary & { flags?: Record<string, boolean | undefined> } }) {
  const flags = item.flags ?? {};
  return (
    <>
      {flags.approved === false ? <Chip tone="warn">Approval to confirm</Chip> : null}
      {flags.verified === false ? <Chip>Pending verification</Chip> : null}
      {flags.verified === true ? <Chip tone="good">Verified</Chip> : null}
      {flags.consentObtained === false ? <Chip tone="warn">Consent not recorded</Chip> : null}
      {item.isDemo ? <SampleChip /> : null}
    </>
  );
}

export function ContentListScreen() {
  const params = useParams<{ type: string }>();
  if (!isContentType(params.type)) return <NotFoundType />;
  return <ContentList key={params.type} type={params.type} />;
}

function useQueryState() {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const set = useCallback(
    (patch: Record<string, string | null>) => {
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
  return { search, set };
}

function ContentList({ type }: { type: ContentType }) {
  const labels = CONTENT_TYPE_LABELS[type];
  const config = CONTENT_CONFIG[type];
  const { can } = useSession();
  const { search, set } = useQueryState();
  const status = (search.get("status") ?? "") as ContentStatus | "";
  const demo = search.get("demo") ?? "";
  const sort = (search.get("sort") ?? "updated_desc") as ContentListParams["sort"];
  const page = Number(search.get("page") ?? "1") || 1;
  const qParam = search.get("q") ?? "";
  const [q, setQ] = useState(qParam);
  const [creating, setCreating] = useState(false);
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    if (q === qParam) return;
    const t = setTimeout(() => set({ q: q || null }), 300);
    return () => clearTimeout(t);
  }, [q, qParam, set]);

  const fetchList = useCallback(
    () =>
      contentApi.list(type, {
        q: qParam || undefined,
        status: status || undefined,
        isDemo: DEMO_FILTER[demo],
        sort,
        page,
        pageSize: PAGE_SIZE,
      }),
    [type, qParam, status, demo, sort, page],
  );
  const { data, error, reload: load } = useResource<{ items: ContentSummary[]; total: number }>(fetchList);

  const filtered = Boolean(qParam || status || demo);
  const clearFilters = () => {
    setQ("");
    set({ q: null, status: null, demo: null });
  };
  const orderable = (ORDERABLE_TYPES as readonly ContentType[]).includes(type);

  return (
    <>
      <PageHeader
        title={labels.plural}
        description={config.description}
        actions={
          <>
            {orderable && can("content.publish") ? (
              <Btn size="sm" onClick={() => setOrdering(true)}>
                Change order on the site
              </Btn>
            ) : null}
            {can("content.edit") ? (
              <Btn size="sm" variant="primary" onClick={() => setCreating(true)}>
                <PlusIcon />
                New {labels.singular.toLowerCase()}
              </Btn>
            ) : null}
          </>
        }
      />

      <section aria-label={labels.plural} className={CARD}>
        <ListToolbar
          type={type}
          q={q}
          onQ={setQ}
          status={status}
          demo={demo}
          sort={sort ?? "updated_desc"}
          set={set}
          filtered={filtered}
          onClear={clearFilters}
          total={data?.total ?? null}
        />

        {error ? (
          <div className="px-5 pb-6 sm:px-7">
            <ErrorBlock message={error} onRetry={load} />
          </div>
        ) : null}
        {!data && !error ? (
          <div className="px-5 sm:px-7">
            <LoadingBlock />
          </div>
        ) : null}
        {data ? (
          <ListResults
            type={type}
            data={data}
            filtered={filtered}
            onClear={clearFilters}
            onCreate={can("content.edit") ? () => setCreating(true) : undefined}
          />
        ) : null}
      </section>
      {data ? <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={(p) => set({ page: String(p) })} /> : null}

      <CreateDialog type={type} open={creating} onClose={() => setCreating(false)} />
      {orderable && ordering ? <OrderDialog type={type} open={ordering} onClose={() => setOrdering(false)} onSaved={load} /> : null}
    </>
  );
}

/** Search, status, sample and sort on one 36px row, with the count at the right. */
function ListToolbar({
  type,
  q,
  onQ,
  status,
  demo,
  sort,
  set,
  filtered,
  onClear,
  total,
}: {
  type: ContentType;
  q: string;
  onQ: (q: string) => void;
  status: string;
  demo: string;
  sort: string;
  set: (patch: Record<string, string | null>) => void;
  filtered: boolean;
  onClear: () => void;
  total: number | null;
}) {
  const labels = CONTENT_TYPE_LABELS[type];
  return (
    <form
      role="search"
      aria-label={`Filter ${labels.plural.toLowerCase()}`}
      onSubmit={(e) => e.preventDefault()}
      className="flex flex-wrap items-center gap-2.5 px-5 pt-5 pb-5 sm:px-7 sm:pt-6"
    >
      <label className="relative w-full sm:w-auto sm:min-w-[12rem] sm:flex-[1_1_18rem]">
        <span className="sr-only">Search</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted">
          <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => onQ(e.target.value)}
          placeholder={`Search ${labels.plural.toLowerCase()}`}
          className={cx(TOOL, "w-full pr-3 pl-10")}
        />
      </label>
      <ToolSelect label="Status" value={status} onValue={(v) => set({ status: v || null })} options={STATUS_OPTIONS} emptyLabel="All but archived" />
      <ToolSelect
        label="Sample content"
        value={demo}
        onValue={(v) => set({ demo: v || null })}
        options={[
          { value: "sample", label: "Sample only" },
          { value: "real", label: "Real only" },
        ]}
        emptyLabel="Real and sample"
      />
      <ToolSelect label="Sort by" value={sort} onValue={(v) => set({ sort: v === "updated_desc" ? null : v })} options={SORTS} />
      {filtered ? (
        <button type="button" onClick={onClear} className="rounded-[4px] px-1 text-step--1 font-semibold text-teal-ink underline underline-offset-2">
          Clear filters
        </button>
      ) : null}
      {total === null ? null : (
        <p className="ml-auto text-step--1 text-muted tabular-nums" aria-live="polite">
          {total} {total === 1 ? labels.singular.toLowerCase() : labels.plural.toLowerCase()}
          {filtered ? " match" : ""}
        </p>
      )}
    </form>
  );
}

/** Toolbar controls: 36px high, 13px text, the same border as form fields. */
const TOOL =
  "h-11 rounded-control border border-control/85 bg-surface text-step--1 text-night placeholder:text-muted/80 " +
  "transition-colors duration-(--dur-feedback) hover:border-control focus-visible:border-teal-ink";

function ToolSelect({
  label,
  value,
  onValue,
  options,
  emptyLabel,
}: {
  label: string;
  value: string;
  onValue: (v: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
  emptyLabel?: string;
}) {
  return (
    <label className="relative min-w-0 grow basis-full min-[26rem]:basis-[calc(50%-0.4rem)] sm:grow-0 sm:basis-auto">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onValue(e.target.value)} className={cx(TOOL, "w-full appearance-none truncate pr-9 pl-4 font-semibold")}>
        {emptyLabel === undefined ? null : <option value="">{emptyLabel}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 right-3.5 size-3.5 -translate-y-1/2 text-muted">
        <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
      <path d="M8 3.5v9M3.5 8h9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ListResults(props: {
  type: ContentType;
  data: { items: ContentSummary[]; total: number };
  filtered: boolean;
  onClear: () => void;
  onCreate?: () => void;
}) {
  const { type, data, filtered } = props;
  const labels = CONTENT_TYPE_LABELS[type];
  const plural = labels.plural.toLowerCase();
  let emptyAction: ReactNode = null;
  if (filtered) emptyAction = <Btn onClick={props.onClear}>Clear filters</Btn>;
  else if (props.onCreate) {
    emptyAction = (
      <Btn variant="primary" onClick={props.onCreate}>
        Add the first {labels.singular.toLowerCase()}
      </Btn>
    );
  }
  if (data.items.length === 0) {
    return (
      <div className="px-5 pb-6 sm:px-7 sm:pb-7">
        <EmptyState title={filtered ? `No ${plural} match these filters` : `No ${plural} yet`} action={emptyAction} />
      </div>
    );
  }
  return <ContentTable type={type} items={data.items} />;
}

const HEAD = "h-12 px-4 text-step--1 font-medium text-muted first:pl-5 sm:first:pl-7 last:pr-5 sm:last:pr-7";
const CELL = "px-4 py-3 first:pl-5 sm:first:pl-7 last:pr-5 sm:last:pr-7";

/** A tinted square with the content type's icon: mint once it's on the site, neutral before. */
function TypeTile({ type, status }: { type: ContentType; status: ContentStatus }) {
  const live = status === "published" || status === "changed";
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-[10px]",
        live ? "bg-(--cms-mint) text-teal-ink" : "bg-(--cms-quiet) text-muted",
      )}
    >
      <svg viewBox="0 0 20 20" className="size-5">
        <path d={TYPE_ICON[type]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

const TYPE_ICON: Record<ContentType, string> = {
  programme: "M3.5 4.5h5v5h-5zM11.5 4.5h5v5h-5zM3.5 12.5h5v3h-5zM11.5 12.5h5v3h-5z",
  event: "M4 5.5h12v10.5H4zM4 9h12M7.5 3.5v3M12.5 3.5v3",
  story: "M4 5h12v8H9l-3.5 3v-3H4z",
  post: "M4.5 4h11v12h-11zM7 7.5h6M7 10.5h6M7 13.5h4",
  resource: "M10 3.5v9M6.5 9l3.5 3.5L13.5 9M4.5 16h11",
  report: "M5.5 3.5h6l3 3v10h-9zM8 10h4M8 13h4",
  partner: "M7 9a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM13.5 9.5a2 2 0 100-4 2 2 0 000 4zM2.5 16c.6-2.6 2.3-4 4.5-4s3.9 1.4 4.5 4M12 12.2c2.4-.4 4.4.9 5 3.3",
  impact_stat: "M4 16V10M8 16V6M12 16v-4M16 16V4",
  tour_stop: "M10 17s5-4.6 5-8.5a5 5 0 00-10 0C5 12.4 10 17 10 17zM10 10.5a2 2 0 100-4 2 2 0 000 4z",
  team_member: "M10 9.5a3 3 0 100-6 3 3 0 000 6zM4.5 16.5c.7-3 2.9-4.5 5.5-4.5s4.8 1.5 5.5 4.5",
  page: "M5.5 3.5h6l3 3v10h-9zM11.5 3.5v3h3",
};

function ContentTable({ type, items }: { type: ContentType; items: ContentSummary[] }) {
  const config = CONTENT_CONFIG[type];
  return (
    <>
      {/* Phones: stacked rows. */}
      <ul className="flex flex-col border-t border-line md:hidden">
        {items.map((item) => (
          <li key={item.id} className="border-b border-line last:border-b-0">
            <Link
              href={`/admin/content/${type}/${item.id}`}
              className="flex items-start gap-3 px-5 py-4 no-underline hover:bg-(--cms-hover) focus-visible:-outline-offset-2"
            >
              <TypeTile type={type} status={item.status} />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="text-step-0 font-semibold text-night">{item.title || "Untitled"}</span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-step--1 text-muted">
                  <StatusPill status={item.status} />
                  <span>{formatWhen(item.updatedAt)}</span>
                  <FlagChips item={item} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Tablets and up: a table. */}
      <table className="hidden w-full border-collapse text-left md:table">
        <caption className="sr-only">{CONTENT_TYPE_LABELS[type].plural}</caption>
        <thead className="border-y border-line">
          <tr>
            <th scope="col" className={HEAD}>
              {config.titleLabel}
            </th>
            <th scope="col" className={cx(HEAD, "w-[13rem]")}>
              Status
            </th>
            <th scope="col" className={cx(HEAD, "w-[10rem]")}>
              Updated
            </th>
            <th scope="col" className={cx(HEAD, "hidden w-[12rem] lg:table-cell")}>
              Edited by
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="relative border-b border-line transition-colors duration-(--dur-feedback) last:border-b-0 hover:bg-(--cms-hover)">
              <td className={cx(CELL, "h-[4.25rem]")}>
                <span className="flex items-center gap-3.5">
                  <TypeTile type={type} status={item.status} />
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                    <Link
                      href={`/admin/content/${type}/${item.id}`}
                      className="text-step-0 font-semibold text-night no-underline after:absolute after:inset-0 hover:underline hover:underline-offset-2 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-(--focus-color)"
                    >
                      {item.title || "Untitled"}
                    </Link>
                    <FlagChips item={item} />
                  </span>
                </span>
              </td>
              <td className={CELL}>
                <StatusPill status={item.status} />
              </td>
              <td className={cx(CELL, "text-step--1 whitespace-nowrap text-muted")}>{formatWhen(item.updatedAt)}</td>
              <td className={cx(CELL, "hidden truncate text-step--1 text-muted lg:table-cell")}>{item.updatedBy?.name ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function CreateDialog({ type, open, onClose }: { type: ContentType; open: boolean; onClose: () => void }) {
  const labels = CONTENT_TYPE_LABELS[type];
  const config = CONTENT_CONFIG[type];
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError(`Give the ${labels.singular.toLowerCase()} a ${config.titleLabel.toLowerCase()}`);
      return;
    }
    setBusy(true);
    try {
      const created = await contentApi.create(type, { title: title.trim(), isDemo });
      invalidateRefs(type);
      toast.success(`Created “${created.title}” as a draft`);
      onClose();
      router.push(`/admin/content/${type}/${created.id}`);
    } catch (e) {
      setError(e instanceof ApiClientError ? (e.fields.title ?? e.message) : messageOf(e));
      setBusy(false);
    }
  };

  const slug = slugify(title);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`New ${labels.singular.toLowerCase()}`}
      description="Starts as a draft. Nothing goes on the site until you publish."
      size="sm"
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextInput
          label={config.titleLabel}
          value={title}
          onValue={(v) => {
            setTitle(v);
            setError(null);
          }}
          max={160}
          error={error}
          autoFocus
          required
        />
        {config.routable ? (
          <p className="-mt-2 text-[0.8125rem] break-all text-muted">
            {SITE_HOST}
            {config.previewPath(slug || "…")}
          </p>
        ) : null}
        <Toggle label="This is sample content" help="Shows a “Sample content” marker on the site." checked={isDemo} onChecked={setIsDemo} />
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Btn size="sm" onClick={onClose}>
            Cancel
          </Btn>
          <Btn size="sm" type="submit" variant="primary" loading={busy}>
            Create draft
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}

function OrderDialog({ type, open, onClose, onSaved }: { type: ContentType; open: boolean; onClose: () => void; onSaved: () => void }) {
  const labels = CONTENT_TYPE_LABELS[type];
  const toast = useToast();
  const [items, setItems] = useState<ContentSummary[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    contentApi.list(type, { sort: "manual", pageSize: 100 }).then(
      (r) => setItems(r.items),
      (e) => toast.error(messageOf(e)),
    );
  }, [open, type, toast]);

  const move = (from: number, to: number) => {
    if (!items || to < 0 || to >= items.length) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setItems(next);
  };

  const save = async () => {
    if (!items) return;
    setBusy(true);
    try {
      const res = await contentApi.reorder(type, items.map((i) => i.id));
      toast.success(res.revalidated ? "Order saved. It's live on the site." : "Order saved. The site will update within a minute.");
      invalidateRefs(type);
      onSaved();
      onClose();
    } catch (e) {
      toast.error(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Order of ${labels.plural.toLowerCase()} on the site`}
      description="The new order goes live when you save it."
      size="md"
      footer={
        <>
          <Btn size="sm" onClick={onClose}>
            Cancel
          </Btn>
          <Btn size="sm" variant="primary" loading={busy} onClick={() => void save()} disabled={!items}>
            Save order
          </Btn>
        </>
      }
    >
      {items ? (
        <ol className="flex flex-col rounded-[8px] border border-line">
          {items.map((item, i) => (
            <li key={item.id} className="flex items-center gap-2 border-b border-line px-3 py-1.5 last:border-b-0">
              <span className="w-6 text-[0.8125rem] font-semibold text-muted tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-step-0 font-semibold">{item.title || "Untitled"}</span>
              <StatusPill status={item.status} className="hidden sm:inline-flex" />
              <Btn size="sm" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${item.title} up`}>
                ↑
              </Btn>
              <Btn size="sm" onClick={() => move(i, i + 1)} disabled={i === items.length - 1} aria-label={`Move ${item.title} down`}>
                ↓
              </Btn>
            </li>
          ))}
        </ol>
      ) : (
        <LoadingBlock />
      )}
    </Dialog>
  );
}
