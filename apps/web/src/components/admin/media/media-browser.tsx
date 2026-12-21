"use client";

import { MEDIA_KINDS, type Media, type MediaKind } from "@create/contract";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useResource } from "../use-resource";
import { mediaApi } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";
import { useSession } from "../session";
import { Btn, ErrorBlock, formatBytes, LoadingBlock, Pagination, SampleChip } from "../ui";
import { CARD, CardHeader, MiniSelect, SearchBox } from "../screens/list-kit";
import { KIND_LABELS, KIND_PLURAL, MediaThumb, needsAlt } from "./media-shared";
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
  /** Library page: the uploader opens by itself when files are dragged over the browser. */
  uploaderOpen?: boolean;
  /** Library page: show the browser in a card with this title. */
  title?: string;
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
  title,
}: MediaBrowserProps) {
  const { can } = useSession();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [kindFilter, setKindFilter] = useState<string>(kind ?? "");
  const [folder, setFolder] = useState("");
  const [page, setPage] = useState(1);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showUpload, setShowUpload] = useState(false);
  const canUpload = can("media.upload");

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

  const toolbar = (
    <MediaToolbar
      q={q}
      onQ={setQ}
      kind={kind}
      kindFilter={kindFilter}
      onKind={(v) => {
        setKindFilter(v);
        setPage(1);
      }}
      folder={folder}
      folders={data?.folders ?? []}
      onFolder={(v) => {
        setFolder(v);
        setPage(1);
      }}
      total={title ? undefined : data?.total}
      view={view}
      onView={setView}
      canUpload={canUpload}
      showUpload={showUpload}
      onToggleUpload={() => setShowUpload((v) => !v)}
    />
  );

  return (
    <div
      onDragEnter={
        uploaderOpen && canUpload
          ? (e) => {
              if (e.dataTransfer.types.includes("Files")) setShowUpload(true);
            }
          : undefined
      }
    >
      <Frame title={title} count={data?.total} toolbar={toolbar}>
        {canUpload && showUpload ? (
          <Uploader kind={kind} folder={folder || undefined} onUploaded={onUploaded} compact={!uploaderOpen} />
        ) : null}

        {error ? <ErrorBlock message={error} onRetry={() => void load()} /> : null}
        {!data && !error ? <LoadingBlock label="Loading files…" /> : null}
        {data ? (
          <MediaResults
            items={data.items}
            filtered={Boolean(debouncedQ || folder || (!kind && kindFilter))}
            view={view}
            selectedId={selectedId}
            onChoose={onChoose}
            chooseLabel={chooseLabel}
            onUpload={canUpload && !showUpload ? () => setShowUpload(true) : undefined}
          />
        ) : null}

        {data ? <Pagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} /> : null}
      </Frame>
    </div>
  );
}

/** In the library the browser sits in a titled card; in pickers it is bare inside the dialog. */
function Frame({ title, count, toolbar, children }: { title?: string; count?: number; toolbar: ReactNode; children: ReactNode }) {
  if (!title) {
    return (
      <div className="flex flex-col gap-5">
        {toolbar}
        {children}
      </div>
    );
  }
  return (
    <section aria-labelledby="media-files-title" className={CARD}>
      <CardHeader id="media-files-title" title={title} count={count} />
      <div className="flex flex-col gap-6 px-5 pb-7 sm:px-7">
        {toolbar}
        {children}
      </div>
    </section>
  );
}

const kindOptions = MEDIA_KINDS.map((k) => ({ value: k, label: KIND_PLURAL[k] }));

function MediaToolbar({
  q,
  onQ,
  kind,
  kindFilter,
  onKind,
  folder,
  folders,
  onFolder,
  total,
  view,
  onView,
  canUpload,
  showUpload,
  onToggleUpload,
}: {
  q: string;
  onQ: (q: string) => void;
  kind?: MediaKind;
  kindFilter: string;
  onKind: (v: string) => void;
  folder: string;
  folders: string[];
  onFolder: (v: string) => void;
  total?: number;
  view: "grid" | "list";
  onView: (view: "grid" | "list") => void;
  canUpload: boolean;
  showUpload: boolean;
  onToggleUpload: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchBox value={q} onValue={onQ} placeholder="Search files" className="w-full sm:w-72" />
      {kind ? null : (
        <MiniSelect
          label="Type"
          value={kindFilter}
          onValue={onKind}
          options={kindOptions}
          emptyLabel="All types"
          className="w-[calc(50%-0.375rem)] sm:w-44"
        />
      )}
      {folders.length || folder ? (
        <MiniSelect
          label="Folder"
          value={folder}
          onValue={onFolder}
          options={folders.map((f) => ({ value: f, label: f }))}
          emptyLabel="All folders"
          className="w-[calc(50%-0.375rem)] sm:w-48"
        />
      ) : null}
      <div className="ml-auto flex items-center gap-3">
        <p className="text-[14px] whitespace-nowrap text-muted" aria-live="polite">
          {total === undefined ? "" : fileCount(total)}
        </p>
        <ViewToggle view={view} onView={onView} />
        {canUpload ? (
          <Btn variant="primary" onClick={onToggleUpload} aria-expanded={showUpload}>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
              <path d="M8 11V3M4.75 6.25 8 3l3.25 3.25M3 13h10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Upload new file
          </Btn>
        ) : null}
      </div>
    </div>

  );
}

type ItemsProps = Pick<MediaBrowserProps, "selectedId" | "onChoose" | "chooseLabel"> & { items: Media[] };

function MediaResults({
  filtered,
  view,
  onUpload,
  ...items
}: ItemsProps & { filtered: boolean; view: "grid" | "list"; onUpload?: () => void }) {
  if (items.items.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-4 rounded-[12px] border border-[#E4E1D8] bg-surface px-6 py-14 text-[15px]">
        <p className="text-muted">{filtered ? "No files match. Try another search or folder." : "No files yet."}</p>
        {!filtered && onUpload ? (
          <Btn variant="secondary" onClick={onUpload}>
            Upload a file
          </Btn>
        ) : null}
      </div>
    );
  }
  return view === "grid" ? <MediaGrid {...items} /> : <MediaRows {...items} />;
}

function ViewToggle({ view, onView }: { view: "grid" | "list"; onView: (view: "grid" | "list") => void }) {
  return (
    <div role="group" aria-label="View" className="flex h-11 items-center rounded-full border border-[#D6D2C6] bg-surface p-1">
      {(["grid", "list"] as const).map((v) => {
        const on = view === v;
        return (
          <button
            key={v}
            type="button"
            aria-pressed={on}
            onClick={() => onView(v)}
            title={v === "grid" ? "Grid" : "List"}
            className={cx(
              "flex h-full items-center justify-center rounded-full px-3 transition-colors duration-(--dur-feedback)",
              on ? "bg-night text-surface" : "text-muted hover:text-night",
            )}
          >
            <span className="sr-only">{v === "grid" ? "Grid" : "List"}</span>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
              {v === "grid" ? (
                <path d="M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              ) : (
                <path d="M2.5 4h11M2.5 8h11M2.5 12h11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              )}
            </svg>
          </button>
        );
      })}
    </div>
  );
}

function fileCount(total: number) {
  return `${total} ${total === 1 ? "file" : "files"}`;
}

function metaLine(m: Media) {
  if (m.kind === "image") return m.width ? `${m.width} × ${m.height}, ${formatBytes(m.size)}` : formatBytes(m.size);
  return `${m.kind === "document" ? "PDF" : "Video"}, ${formatBytes(m.size)}`;
}

function MediaGrid({ items, selectedId, onChoose, chooseLabel }: ItemsProps) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(12.5rem,1fr))] sm:gap-x-6 sm:gap-y-7">
      {items.map((m) => {
        const selected = selectedId === m.id;
        const missingAlt = needsAlt(m);
        return (
          <li key={m.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onChoose(m)}
              aria-label={`${chooseLabel(m)}: ${m.originalFilename}`}
              className="group flex w-full flex-col gap-3 rounded-[14px] text-left focus-visible:outline-offset-4"
            >
              <span
                className={cx(
                  "relative block aspect-square w-full overflow-hidden rounded-[12px] border bg-surface transition-colors duration-(--dur-feedback)",
                  selected ? "border-teal-ink ring-2 ring-teal-ink" : "border-[#E4E1D8] group-hover:border-night",
                )}
              >
                <MediaThumb media={m} fit="auto" />
                {selected ? (
                  <span className="absolute top-2.5 right-2.5 flex size-7 items-center justify-center rounded-full bg-teal-ink text-surface">
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                ) : null}
                {m.isDemo ? (
                  <span className="absolute bottom-2.5 left-2.5">
                    <SampleChip />
                  </span>
                ) : null}
              </span>
              <span className="min-w-0 px-1">
                <span className="block truncate text-[15px] font-semibold">{m.originalFilename || m.key}</span>
                {missingAlt ? (
                  <span className="mt-0.5 flex items-center gap-1.5 text-[14px] font-semibold text-danger">
                    <span aria-hidden="true" className="size-2 rounded-full bg-danger" />
                    Needs a description
                  </span>
                ) : (
                  <span className="mt-0.5 block truncate text-[14px] text-muted">
                    {metaLine(m)}
                  </span>
                )}
                {selected ? <span className="sr-only">Selected</span> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function MediaRows({ items, selectedId, onChoose, chooseLabel }: ItemsProps) {
  return (
    <ul className="divide-y divide-[#E4E1D8] overflow-hidden rounded-[12px] border border-[#E4E1D8] bg-surface">
      {items.map((m) => {
        const selected = selectedId === m.id;
        return (
          <li key={m.id} className={cx("flex min-h-[68px] items-center gap-4 px-4 py-2.5 text-[15px] sm:px-6", selected ? "bg-[#E3F2EE]" : "")}>
            <span className="block size-12 shrink-0 overflow-hidden rounded-[8px] border border-[#E4E1D8] bg-surface">
              <MediaThumb media={m} fit="auto" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{m.originalFilename || m.key}</span>
              {needsAlt(m) ? <span className="block text-[14px] font-semibold text-danger">Needs a description</span> : null}
            </span>
            <span className="hidden w-32 shrink-0 text-[14px] text-muted md:block">{KIND_LABELS[m.kind]}</span>
            <span className="hidden w-20 shrink-0 text-[14px] text-muted tabular-nums sm:block">{formatBytes(m.size)}</span>
            <span className="hidden w-28 shrink-0 text-[14px] text-muted tabular-nums lg:block">{m.width ? `${m.width}×${m.height}` : ""}</span>
            <span className="hidden w-32 shrink-0 truncate text-[14px] text-muted xl:block">{m.folder}</span>
            <Btn variant={selected ? "primary" : "secondary"} onClick={() => onChoose(m)}>
              {chooseLabel(m)}
              <span className="sr-only">: {m.originalFilename}</span>
            </Btn>
          </li>
        );
      })}
    </ul>
  );
}
