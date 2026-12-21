"use client";

import { MEDIA_KINDS, type Media, type MediaKind } from "@create/contract";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useResource } from "../use-resource";
import { mediaApi } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";
import { SelectInput, TextInput } from "../fields";
import { useSession } from "../session";
import { Btn, EmptyState, ErrorBlock, formatBytes, LoadingBlock, Pagination, SampleChip } from "../ui";
import { KIND_PLURAL, MediaThumb, needsAlt } from "./media-shared";
import { Uploader } from "./uploader";

export type MediaBrowserProps = {
  /** Lock the browser to one kind (a PDF field only shows documents). */
  kind?: MediaKind;
  selectedId?: string | null;
  onChoose: (media: Media) => void;
  /** Label on each item's button: "Use this image", "Open". */
  chooseLabel: (media: Media) => string;
  /** Bumped by the parent to force a reload (after edits elsewhere). */
  refreshKey?: number;
  pageSize?: number;
  /** In the library page the uploader is always visible; in pickers it's behind a button. */
  uploaderOpen?: boolean;
};

const PAGE_SIZE = 24;

export function MediaBrowser({
  kind,
  selectedId,
  onChoose,
  chooseLabel,
  refreshKey = 0,
  pageSize = PAGE_SIZE,
  uploaderOpen = false,
}: MediaBrowserProps) {
  const { can } = useSession();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [kindFilter, setKindFilter] = useState<string>(kind ?? "");
  const [folder, setFolder] = useState("");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showUpload, setShowUpload] = useState(uploaderOpen);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const fetchPage = useCallback(
    () =>
      mediaApi
        .list({
          q: debouncedQ || undefined,
          kind: (kindFilter || undefined) as MediaKind | undefined,
          folder: folder || undefined,
          page,
          pageSize,
        })
        .then((res) => ({ ...res, forRefresh: refreshKey })),
    [debouncedQ, kindFilter, folder, page, pageSize, refreshKey],
  );
  const { data, error, reload: load } = useResource(fetchPage);

  const onUploaded = (items: Media[]) => {
    load();
    if (items.length === 1) onChoose(items[0]);
  };

  let uploadArea: ReactNode = null;
  if (can("media.upload")) {
    uploadArea = showUpload ? (
      <Uploader kind={kind} folder={folder || undefined} onUploaded={onUploaded} compact={!uploaderOpen} />
    ) : (
      <div>
        <Btn variant="primary" size="sm" onClick={() => setShowUpload(true)}>
          Upload new file
        </Btn>
      </div>
    );
  }

  const kindOptions = MEDIA_KINDS.map((k) => ({ value: k, label: KIND_PLURAL[k] }));

  return (
    <div className="flex flex-col gap-4">
      {uploadArea}

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <TextInput
          label="Search"
          type="search"
          value={q}
          onValue={setQ}
          placeholder="File name, description or caption"
        />
        {kind ? null : (
          <SelectInput
            label="Type"
            value={kindFilter}
            onValue={(v) => {
              setKindFilter(v);
              setPage(1);
            }}
            options={kindOptions}
            emptyLabel="All types"
          />
        )}
        <SelectInput
          label="Folder"
          value={folder}
          onValue={(v) => {
            setFolder(v);
            setPage(1);
          }}
          options={(data?.folders ?? []).map((f) => ({ value: f, label: f }))}
          emptyLabel="All folders"
        />
      </div>

      <div className="flex items-center justify-between gap-2 text-step--1">
        <p className="text-muted" aria-live="polite">
          {data ? fileCount(data.total) : ""}
        </p>
        <ViewToggle view={view} onView={setView} />
      </div>

      {error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
      {!data && !error ? <LoadingBlock label="Loading files…" /> : null}
      {data ? (
        <MediaResults
          items={data.items}
          filtered={Boolean(debouncedQ || folder)}
          view={view}
          selectedId={selectedId}
          onChoose={onChoose}
          chooseLabel={chooseLabel}
        />
      ) : null}

      {data ? <Pagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} /> : null}
    </div>
  );
}

type ItemsProps = Pick<MediaBrowserProps, "selectedId" | "onChoose" | "chooseLabel"> & { items: Media[] };

function MediaResults({ filtered, view, ...items }: ItemsProps & { filtered: boolean; view: "grid" | "list" }) {
  if (items.items.length === 0) {
    return (
      <EmptyState title={filtered ? "No files match" : "No files yet"}>
        {filtered ? "Try a different search or folder." : "Upload photos, logos, reports and videos here once, then reuse them anywhere on the site."}
      </EmptyState>
    );
  }
  return view === "grid" ? <MediaGrid {...items} /> : <MediaRows {...items} />;
}

function ViewToggle({ view, onView }: { view: "grid" | "list"; onView: (view: "grid" | "list") => void }) {
  return (
    <div role="group" aria-label="View" className="flex gap-1">
      {(["grid", "list"] as const).map((v) => (
        <Btn key={v} size="sm" variant={view === v ? "primary" : "secondary"} aria-pressed={view === v} onClick={() => onView(v)}>
          {v === "grid" ? "Grid" : "List"}
        </Btn>
      ))}
    </div>
  );
}

function fileCount(total: number) {
  return `${total} ${total === 1 ? "file" : "files"}`;
}

function MediaGrid({ items, selectedId, onChoose, chooseLabel }: ItemsProps) {
  return (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onChoose(m)}
                aria-label={`${chooseLabel(m)}: ${m.originalFilename}`}
                className={cx(
                  "group flex w-full flex-col overflow-hidden border bg-surface text-left",
                  selectedId === m.id ? "border-2 border-teal-ink" : "border-line hover:border-night",
                )}
              >
                <span className="block aspect-[4/3] w-full overflow-hidden bg-mist">
                  <MediaThumb media={m} />
                </span>
                <span className="flex flex-col gap-1 px-2.5 py-2">
                  <span className="truncate text-step--1 font-semibold">{m.originalFilename || m.key}</span>
                  <span className="flex flex-wrap gap-1">
                    {needsAlt(m) ? (
                      <span className="text-[0.8125rem] font-semibold text-danger">Needs a description</span>
                    ) : null}
                    {selectedId === m.id ? <span className="text-[0.8125rem] font-semibold text-teal-ink">Selected</span> : null}
                    {m.isDemo ? <SampleChip className="text-[0.75rem]" /> : null}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      );
}

function MediaRows({ items, selectedId, onChoose, chooseLabel }: ItemsProps) {
  return (
        <ul className="divide-y divide-line border border-line bg-surface">
          {items.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-3 py-2">
              <span className="block size-14 shrink-0 overflow-hidden bg-mist">
                <MediaThumb media={m} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{m.originalFilename || m.key}</span>
                <span className="block truncate text-step--1 text-muted">
                  {m.mime} · {formatBytes(m.size)}
                  {m.width ? ` · ${m.width}×${m.height}` : ""}
                  {m.folder ? ` · ${m.folder}` : ""}
                </span>
                {needsAlt(m) ? <span className="text-step--1 font-semibold text-danger">Needs a description</span> : null}
              </span>
              <Btn size="sm" variant={selectedId === m.id ? "primary" : "secondary"} onClick={() => onChoose(m)}>
                {chooseLabel(m)}
                <span className="sr-only">: {m.originalFilename}</span>
              </Btn>
            </li>
          ))}
        </ul>
      );
}
