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
import { ApiClientError, contentApi, messageOf, type ContentListParams } from "@/lib/api-client";
import { Dialog } from "../dialog";
import { SITE_HOST } from "../editor/editor-layout";
import { SelectInput, TextInput, Toggle } from "../fields";
import { CONTENT_CONFIG } from "../form/content-specs";
import { invalidateRefs } from "../reference-picker";
import { useResource } from "../use-resource";
import { useSession } from "../session";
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
              <Btn onClick={() => setOrdering(true)}>Change order on the site</Btn>
            ) : null}
            {can("content.edit") ? (
              <Btn variant="primary" onClick={() => setCreating(true)}>
                New {labels.singular.toLowerCase()}
              </Btn>
            ) : null}
          </>
        }
      />

      <form
        role="search"
        aria-label={`Filter ${labels.plural.toLowerCase()}`}
        onSubmit={(e) => e.preventDefault()}
        className="mb-4 grid gap-3 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] md:items-end"
      >
        <TextInput label="Search" type="search" value={q} onValue={setQ} placeholder={`Search ${labels.plural.toLowerCase()}`} />
        <SelectInput label="Status" value={status} onValue={(v) => set({ status: v || null })} options={STATUS_OPTIONS} emptyLabel="All but archived" />
        <SelectInput
          label="Sample content"
          value={demo}
          onValue={(v) => set({ demo: v || null })}
          options={[
            { value: "sample", label: "Sample content only" },
            { value: "real", label: "Real content only" },
          ]}
          emptyLabel="Real and sample"
        />
        <SelectInput label="Sort by" value={sort ?? "updated_desc"} onValue={(v) => set({ sort: v === "updated_desc" ? null : v })} options={SORTS} />
      </form>

      {error ? <ErrorBlock message={error} onRetry={load} /> : null}
      {!data && !error ? <LoadingBlock /> : null}
      {data ? (
        <ListResults
          type={type}
          data={data}
          filtered={filtered}
          page={page}
          onPage={(p) => set({ page: String(p) })}
          onClear={clearFilters}
          onCreate={can("content.edit") ? () => setCreating(true) : undefined}
        />
      ) : null}

      <CreateDialog type={type} open={creating} onClose={() => setCreating(false)} />
      {orderable && ordering ? <OrderDialog type={type} open={ordering} onClose={() => setOrdering(false)} onSaved={load} /> : null}
    </>
  );
}

function ListResults(props: {
  type: ContentType;
  data: { items: ContentSummary[]; total: number };
  filtered: boolean;
  page: number;
  onPage: (page: number) => void;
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
  const noun = data.total === 1 ? labels.singular.toLowerCase() : plural;
  return (
    <>
      <p className="mb-2 text-step--1 text-muted" aria-live="polite">
        {data.total} {noun}
        {filtered ? " match your filters" : ""}
      </p>
      {data.items.length === 0 ? (
        <EmptyState title={filtered ? `No ${plural} match these filters` : `No ${plural} yet`} action={emptyAction}>
          {filtered ? "Try another search or status." : CONTENT_CONFIG[type].description}
        </EmptyState>
      ) : (
        <ContentTable type={type} items={data.items} />
      )}
      <Pagination page={props.page} pageSize={PAGE_SIZE} total={data.total} onPage={props.onPage} />
    </>
  );
}

function ContentTable({ type, items }: { type: ContentType; items: ContentSummary[] }) {
  const config = CONTENT_CONFIG[type];
  return (
    <>
      {/* Phones: stacked rows. */}
      <ul className="flex flex-col border border-line bg-surface md:hidden">
        {items.map((item) => (
          <li key={item.id} className="border-b border-line last:border-b-0">
            <Link href={`/admin/content/${type}/${item.id}`} className="flex flex-col gap-1.5 px-4 py-3 no-underline hover:bg-mist">
              <span className="font-semibold text-night underline-offset-2">{item.title || "Untitled"}</span>
              <span className="flex flex-wrap gap-1.5">
                <StatusPill status={item.status} />
                <FlagChips item={item} />
              </span>
              <span className="text-step--1 text-muted">
                Edited {formatWhen(item.updatedAt)}
                {item.updatedBy ? ` by ${item.updatedBy.name}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {/* Tablets and up: a table. */}
      <div className="hidden overflow-x-auto border border-line bg-surface md:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{CONTENT_TYPE_LABELS[type].plural}</caption>
          <thead className="border-b border-line bg-paper text-step--1">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                {config.titleLabel}
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Status
              </th>
              <th scope="col" className="px-4 py-2.5 font-semibold">
                Last edited
              </th>
              {config.routable ? (
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Web address
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-line last:border-b-0 hover:bg-paper">
                <td className="max-w-[28rem] px-4 py-3 align-top">
                  <Link href={`/admin/content/${type}/${item.id}`} className="font-semibold text-night underline decoration-line underline-offset-4 hover:decoration-night">
                    {item.title || "Untitled"}
                  </Link>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    <FlagChips item={item} />
                  </span>
                </td>
                <td className="px-4 py-3 align-top">
                  <StatusPill status={item.status} />
                </td>
                <td className="px-4 py-3 align-top text-step--1 whitespace-nowrap">
                  {formatWhen(item.updatedAt)}
                  {item.updatedBy ? <span className="block text-muted">by {item.updatedBy.name}</span> : null}
                </td>
                {config.routable ? (
                  <td className="px-4 py-3 align-top text-step--1 text-muted">{item.path ?? config.previewPath(item.slug)}</td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
      description="It starts as a draft. Nothing appears on the site until you publish."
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
          <p className="text-step--1 text-muted">
            Web address: {SITE_HOST}
            {config.previewPath(slug || "…")}
            <br />
            You can change it later.
          </p>
        ) : null}
        <Toggle label="This is sample content" help="Shows a “Sample content” marker on the site." checked={isDemo} onChecked={setIsDemo} />
        <div className="flex justify-end gap-2">
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn type="submit" variant="primary" loading={busy}>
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
      description="Move items up or down. The new order goes live as soon as you save it."
      size="md"
      footer={
        <>
          <Btn onClick={onClose}>Cancel</Btn>
          <Btn variant="primary" loading={busy} onClick={() => void save()} disabled={!items}>
            Save order
          </Btn>
        </>
      }
    >
      {items ? (
        <ol className="flex flex-col border border-line">
          {items.map((item, i) => (
            <li key={item.id} className="flex items-center gap-2 border-b border-line px-3 py-2 last:border-b-0">
              <span className="w-6 text-step--1 font-semibold text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{item.title || "Untitled"}</span>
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
