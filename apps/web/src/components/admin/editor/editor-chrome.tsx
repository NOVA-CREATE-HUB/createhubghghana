"use client";

import type { Revision } from "@create/contract";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { messageOf } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";
import { Dialog } from "../dialog";
import { Fields } from "../form/renderer";
import type { FieldSpec, Json } from "../form/spec";
import { useMediaItem } from "../media/media-shared";
import { useResource } from "../use-resource";
import { Btn, ErrorBlock, formatDateTime, formatTime, LoadingBlock, Notice, Spinner } from "../ui";
import type { Conflict, SaveState } from "./use-autosave";

export function SaveIndicator({
  state,
  lastSavedAt,
  error,
  onRetry,
  readOnly,
}: {
  state: SaveState;
  lastSavedAt: Date | null;
  error: string | null;
  onRetry: () => void;
  readOnly?: boolean;
}) {
  if (readOnly) return <span className="text-step--1 text-muted">View only</span>;
  let body: ReactNode;
  switch (state) {
    case "saving":
      body = (
        <span className="flex items-center gap-1.5 text-muted">
          <Spinner className="size-3.5" /> Saving…
        </span>
      );
      break;
    case "dirty":
      body = <span className="text-muted">Unsaved changes</span>;
      break;
    case "error":
      body = (
        <span className="flex flex-wrap items-center gap-1.5 font-semibold text-danger">
          Couldn&apos;t save
          <button type="button" onClick={onRetry} className="text-teal-ink underline underline-offset-2">
            Retry
          </button>
          <span className="sr-only">: {error}</span>
        </span>
      );
      break;
    case "conflict":
      body = <span className="font-semibold text-danger">Not saved: someone else changed this</span>;
      break;
    default:
      body = <span className="text-muted">{lastSavedAt ? `Saved ${formatTime(lastSavedAt)}` : "All changes saved"}</span>;
  }
  return (
    <span role="status" aria-live="polite" className="text-step--1">
      {body}
    </span>
  );
}

export function ConflictDialog({
  conflict,
  onReload,
  onKeepMine,
}: {
  conflict: Conflict | null;
  onReload: () => void;
  onKeepMine: () => void;
}) {
  return (
    <Dialog
      open={conflict !== null}
      onClose={() => undefined}
      title="Someone else changed this"
      size="sm"
      footer={
        <>
          <Btn onClick={onReload}>Reload their version</Btn>
          <Btn variant="primary" onClick={onKeepMine}>
            Keep my version
          </Btn>
        </>
      }
    >
      <p>
        {conflict?.by ? `${conflict.by} saved` : "A newer version was saved"} while you were editing
        {conflict?.updatedAt ? ` (at ${formatDateTime(conflict.updatedAt)})` : ""}.
      </p>
      <ul className="mt-3 list-disc pl-5 text-step--1 text-muted">
        <li>
          <b className="text-night">Reload their version</b> shows their changes. Your unsaved edits since your last save are lost.
        </li>
        <li>
          <b className="text-night">Keep my version</b> saves what you see now over theirs.
        </li>
      </ul>
    </Dialog>
  );
}

export type PublishOutcome = { revalidated: boolean; path: string | null };

export function PublishedBanner({ outcome, onDismiss }: { outcome: PublishOutcome; onDismiss: () => void }) {
  const live = outcome.path ? `/preview/disable?path=${encodeURIComponent(outcome.path)}` : null;
  return (
    <Notice tone="success" className="mb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          {outcome.revalidated ? "Live on the site." : "Publishing… the site will update within a minute."}{" "}
          {live ? (
            <a href={live} target="_blank" rel="noreferrer" className="text-teal-ink underline underline-offset-2">
              View the live page<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
        </p>
        <button type="button" onClick={onDismiss} className="text-step--1 underline underline-offset-2">
          Dismiss
        </button>
      </div>
    </Notice>
  );
}

/** "To publish, finish: …" from the contract's publish schema. Each item jumps to its field. */
export function PublishChecklist({ issues }: { issues: { path: string; label: string; message: string }[] }) {
  if (!issues.length) {
    return (
      <p className="flex items-center gap-2 text-step--1 font-semibold text-teal-ink">
        <span aria-hidden="true" className="size-2.5 rounded-node bg-teal-ink" />
        Ready to publish
      </p>
    );
  }
  return (
    <div className="text-step--1">
      <p className="font-semibold">
        {issues.length} {issues.length === 1 ? "thing" : "things"} to finish before publishing:
      </p>
      <ul className="mt-1 flex flex-col gap-0.5">
        {issues.slice(0, 8).map((issue) => (
          <li key={issue.path}>
            <button type="button" onClick={() => focusField(issue.path)} className="text-left text-teal-ink underline underline-offset-2">
              {issue.label}
            </button>
            <span className="text-muted">: {issue.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Scrolls to a field by its data path and focuses its first control. */
export function focusField(path: string) {
  const parts = path.split(".");
  for (let n = parts.length; n > 0; n--) {
    const el = document.querySelector<HTMLElement>(`[data-path="${CSS.escape(parts.slice(0, n).join("."))}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const control = el.querySelector<HTMLElement>("input, textarea, select, [contenteditable=true], button");
      control?.focus({ preventScroll: true });
      return;
    }
  }
}

export type MenuAction = { label: string; onSelect: () => void; danger?: boolean; disabledReason?: string; hidden?: boolean };

export function MoreMenu({ actions, label = "More actions" }: { actions: MenuAction[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const visible = actions.filter((a) => !a.hidden);
  return (
    <div ref={ref} className="relative">
      <Btn aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
      </Btn>
      {open ? (
        <ul className="absolute right-0 z-40 mt-1 w-72 border border-night bg-surface py-1 shadow-float">
          {visible.map((action) => (
            <li key={action.label}>
              <button
                type="button"
                aria-disabled={action.disabledReason ? true : undefined}
                onClick={() => {
                  if (action.disabledReason) return;
                  setOpen(false);
                  action.onSelect();
                }}
                className={cx(
                  "flex w-full flex-col items-start px-4 py-2 text-left hover:bg-mist focus-visible:bg-mist",
                  action.danger && !action.disabledReason ? "text-danger" : "",
                  action.disabledReason ? "cursor-not-allowed" : "",
                )}
              >
                <span className={cx("font-semibold", action.disabledReason ? "text-muted" : "")}>{action.label}</span>
                {action.disabledReason ? <span className="text-step--1 text-muted">{action.disabledReason}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

type RevisionsProps = {
  loadList: () => Promise<Revision[]>;
  loadOne: (id: string) => Promise<Json>;
  onRestore: (id: string) => Promise<void>;
  specs: FieldSpec[];
  canRestore: boolean;
};

export function RevisionsDialog({ open, onClose, ...props }: RevisionsProps & { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Published versions"
      description="Every time this is published, a copy is kept. Restoring copies it into your draft; it goes live only when you publish."
      size="xl"
    >
      {open ? <RevisionsBody {...props} onClose={onClose} /> : null}
    </Dialog>
  );
}

function RevisionsBody({ loadList, loadOne, onRestore, specs, canRestore, onClose }: RevisionsProps & { onClose: () => void }) {
  const { data: list, error } = useResource(loadList);
  const [selected, setSelected] = useState<{ id: string; payload: Json | null } | null>(null);
  const [viewError, setViewError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const view = async (id: string) => {
    setSelected({ id, payload: null });
    setViewError(null);
    try {
      setSelected({ id, payload: await loadOne(id) });
    } catch (e) {
      setViewError(messageOf(e));
    }
  };

  const restore = async () => {
    if (!selected) return;
    setRestoring(true);
    try {
      await onRestore(selected.id);
      onClose();
    } finally {
      setRestoring(false);
    }
  };

  const chosen = list?.find((r) => r.id === selected?.id);
  const shownError = error ?? viewError;

  return (
    <>
      {shownError ? <ErrorBlock message={shownError} /> : null}
      {!list && !error ? <LoadingBlock /> : null}
      {list && list.length === 0 ? <p className="text-muted">Nothing has been published yet, so there are no versions to go back to.</p> : null}
      {list && list.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-[16rem_minmax(0,1fr)]">
          <RevisionList list={list} selectedId={selected?.id ?? null} onView={(id) => void view(id)} />
          <RevisionView
            selected={selected}
            createdAt={chosen?.createdAt ?? null}
            loading={Boolean(selected && !selected.payload && !viewError)}
            canRestore={canRestore}
            restoring={restoring}
            onRestore={() => void restore()}
            specs={specs}
          />
        </div>
      ) : null}
    </>
  );
}

function RevisionView({
  selected,
  createdAt,
  loading,
  canRestore,
  restoring,
  onRestore,
  specs,
}: {
  selected: { id: string; payload: Json | null } | null;
  createdAt: string | null;
  loading: boolean;
  canRestore: boolean;
  restoring: boolean;
  onRestore: () => void;
  specs: FieldSpec[];
}) {
  if (!selected) return <p className="text-muted">Choose a version to see what it contained.</p>;
  if (loading || !selected.payload) return loading ? <LoadingBlock /> : null;
  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-step--1 text-muted">Version from {createdAt ? formatDateTime(createdAt) : ""}. Read only.</p>
        {canRestore ? (
          <Btn variant="primary" size="sm" loading={restoring} onClick={onRestore}>
            Restore this version to the draft
          </Btn>
        ) : null}
      </div>
      <Fields specs={specs} value={selected.payload} onChange={() => undefined} errors={{}} readOnly />
    </div>
  );
}

function RevisionList({ list, selectedId, onView }: { list: Revision[]; selectedId: string | null; onView: (id: string) => void }) {
  return (
    <ol className="flex flex-col self-start border border-line" aria-label="Versions, newest first">
      {list.map((rev) => (
        <li key={rev.id} className="border-b border-line last:border-b-0">
          <button
            type="button"
            onClick={() => onView(rev.id)}
            aria-current={selectedId === rev.id ? "true" : undefined}
            className={cx("flex w-full flex-col px-3 py-2 text-left hover:bg-mist", selectedId === rev.id ? "bg-lagoon" : "")}
          >
            <span className="font-semibold">{formatDateTime(rev.createdAt)}</span>
            <span className="text-step--1 text-muted">
              {rev.note || "Published"}
              {rev.createdBy ? ` by ${rev.createdBy.name}` : ""}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** How a shared link looks on WhatsApp / X: image, title, description, site. */
export function SharePreview({
  title,
  description,
  imageId,
  host,
}: {
  title: string;
  description: string;
  imageId: string | null;
  host: string;
}) {
  const { media } = useMediaItem(imageId);
  return (
    <figure className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-panel border border-line bg-surface">
        <div className="aspect-[1200/630] w-full bg-mist">
          {media?.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of a CMS image as it will be shared.
            <img src={media.url} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center px-4 text-center text-step--1 text-muted">
              No sharing image chosen. The site&apos;s default image is used.
            </div>
          )}
        </div>
        <div className="flex flex-col gap-0.5 border-t border-line bg-paper px-3 py-2">
          <span className="text-[0.8125rem] text-muted">{host}</span>
          <span className="line-clamp-2 font-semibold leading-snug">{title || "Untitled"}</span>
          <span className="line-clamp-2 text-step--1 text-muted">{description || "No description yet."}</span>
        </div>
      </div>
      <figcaption className="text-step--1 text-muted">How a link to this looks on WhatsApp, X and Facebook (approximately).</figcaption>
    </figure>
  );
}
