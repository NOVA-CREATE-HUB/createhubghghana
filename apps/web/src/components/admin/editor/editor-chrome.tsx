"use client";

import type { ContentStatus, Revision } from "@create/contract";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { messageOf } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";
import { Dialog } from "../dialog";
import { Fields } from "../form/renderer";
import type { FieldSpec, Json } from "../form/spec";
import { useMediaItem } from "../media/media-shared";
import { useResource } from "../use-resource";
import { Btn, ErrorBlock, formatDateTime, formatTime, LoadingBlock, Spinner, StatusPill } from "../ui";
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
  if (readOnly) return <span className="text-step--1 whitespace-nowrap text-muted">View only</span>;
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
      body = <span className="text-muted">{lastSavedAt ? `Saved ${formatTime(lastSavedAt)}` : "Saved"}</span>;
  }
  return (
    <span role="status" aria-live="polite" className="text-step--1 whitespace-nowrap">
      {body}
    </span>
  );
}

/**
 * The editor's sticky bar, in one row on desktop: where you are, the title,
 * its status and save state, then Preview, Save draft, Publish and the
 * overflow menu. On phones it wraps onto a second row.
 */
export function EditorBar({
  back,
  title,
  status,
  indicator,
  previewToggle,
  onSave,
  saving,
  onPublish,
  publishing,
  publishLabel,
  publishBlockedReason,
  menu,
}: {
  back?: { href: string; label: string };
  title: string;
  status: ContentStatus;
  indicator: ReactNode;
  previewToggle: ReactNode;
  onSave?: () => void;
  saving: boolean;
  onPublish?: () => void;
  publishing: boolean;
  publishLabel: string;
  publishBlockedReason?: string;
  menu?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <div className="flex min-w-0 flex-[1_0_18rem] items-center gap-3 max-sm:basis-full">
        {back ? (
          <>
            <a
              href={back.href}
              title={`Back to ${back.label.toLowerCase()}`}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line text-night no-underline hover:bg-(--cms-hover)"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                <path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sr-only">Back to {back.label.toLowerCase()}</span>
            </a>
          </>
        ) : null}
        <h1 className="min-w-0 truncate font-display text-[1.5rem] leading-tight font-bold tracking-[-0.01em] lg:text-[1.75rem] xl:text-[1.875rem]">{title}</h1>
        <StatusPill status={status} className="shrink-0" />
      </div>
      <span className="max-sm:order-1 max-sm:basis-full max-sm:pl-[3.25rem] sm:mr-1">{indicator}</span>
      <div className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-2 max-sm:order-2 max-sm:w-full">
        {previewToggle}
        {onSave ? (
          <Btn onClick={onSave} loading={saving} className="max-sm:px-3.5">
            Save draft
          </Btn>
        ) : null}
        {onPublish ? (
          <Btn
            variant="primary"
            className="max-sm:px-3.5"
            onClick={() => (publishBlockedReason ? undefined : onPublish())}
            aria-disabled={publishBlockedReason ? true : undefined}
            aria-describedby={publishBlockedReason ? "publish-why" : undefined}
            loading={publishing}
            title={publishBlockedReason}
          >
            {publishLabel}
          </Btn>
        ) : null}
        {menu}
      </div>
      {publishBlockedReason ? (
        <span id="publish-why" className="sr-only">
          {publishBlockedReason}
        </span>
      ) : null}
    </div>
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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-teal-ink/40 bg-(--cms-mint) px-5 py-3.5 text-step-0">
      <p className="flex flex-wrap items-center gap-x-2 font-semibold">
        <span aria-hidden="true" className="size-2 rounded-node bg-teal-ink" />
        {outcome.revalidated ? "Live on the site." : "Publishing… the site will update within a minute."}
        {live ? (
          <a href={live} target="_blank" rel="noreferrer" className="text-teal-ink underline underline-offset-2">
            View the live page<span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
      </p>
      <button type="button" onClick={onDismiss} className="rounded-[4px] px-1 text-muted underline underline-offset-2 hover:text-night">
        Dismiss
      </button>
    </div>
  );
}

/** "To publish, finish: …" from the contract's publish schema. Each item jumps to its field. */
export function PublishChecklist({
  issues,
  readyLabel = "Ready to publish",
}: {
  issues: { path: string; label: string; message: string }[];
  readyLabel?: string;
}) {
  if (!issues.length) {
    return (
      <p className="flex items-center gap-2 text-step--1 font-semibold text-teal-ink">
        <span aria-hidden="true" className="size-2 rounded-node bg-teal-ink" />
        {readyLabel}
      </p>
    );
  }
  return (
    <div className="text-step--1">
      <p className="flex items-center gap-2 font-semibold">
        <span aria-hidden="true" className="size-2 rounded-node border-[1.5px] border-night" />
        {issues.length} to finish before publishing
      </p>
      <ul className="mt-2 flex flex-col gap-1.5 pl-4">
        {issues.slice(0, 8).map((issue) => (
          <li key={issue.path} className="leading-snug">
            <button
              type="button"
              onClick={() => focusField(issue.path)}
              className="rounded-[4px] text-left font-semibold text-teal-ink underline decoration-1 underline-offset-2"
            >
              {issue.label}
            </button>
            <span className="text-muted">: {issue.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The top of the side panel: whether it's on the site, what's left to do
 * before publishing, and why publishing is unavailable for this role.
 * `children` adds rows below (web address, sample content).
 */
export function PublishCard({
  live,
  publishedAt,
  livePath,
  issues,
  reason,
  children,
}: {
  live: boolean;
  publishedAt?: string | null;
  livePath?: string | null;
  issues: { path: string; label: string; message: string }[];
  reason?: string;
  children?: ReactNode;
}) {
  const href = livePath ? `/preview/disable?path=${encodeURIComponent(livePath)}` : null;
  const since = publishedAt ? ` since ${formatDateTime(publishedAt)}` : "";
  const where = live ? `On the site${since}.` : "Not on the site yet.";
  return (
    <section aria-labelledby="publish-card-title" className="rounded-[16px] border border-line bg-surface shadow-[0_1px_2px_rgb(22_17_56/0.04),0_12px_32px_-20px_rgb(22_17_56/0.14)]">
      <div className="flex flex-col gap-4 px-6 py-6">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="publish-card-title" className="font-display text-[1.375rem] leading-tight font-semibold">
            Publishing
          </h2>
          {live && href ? (
            <a href={href} target="_blank" rel="noreferrer" className="text-step--1 font-semibold text-teal-ink underline underline-offset-2">
              View live<span className="sr-only"> page (opens in a new tab)</span>
            </a>
          ) : null}
        </div>
        <p className="-mt-3 text-step--1 text-muted">
          {where}
        </p>
        <PublishChecklist issues={issues} readyLabel={reason ? "Ready for review" : undefined} />
        {reason ? <p className="text-[0.8125rem] leading-snug text-muted">{reason}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** A row inside a side-panel card, separated by a hairline. */
export function CardRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("border-t border-line px-6 py-5", className)}>{children}</div>;
}

/** A collapsible side-panel card (Search and sharing). Opens by itself when something inside needs fixing. */
export function DisclosureCard({
  title,
  summary,
  children,
  forceOpen,
}: {
  title: string;
  summary?: string;
  children: ReactNode;
  forceOpen?: boolean;
}) {
  return (
    <details open={forceOpen || undefined} className="group rounded-[16px] border border-line bg-surface shadow-[0_1px_2px_rgb(22_17_56/0.04),0_12px_32px_-20px_rgb(22_17_56/0.14)]">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 rounded-[16px] px-6 py-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-display text-[1.375rem] leading-tight font-semibold">{title}</span>
          {summary ? <span className="block text-step--1 text-muted">{summary}</span> : null}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4 shrink-0 text-muted transition-transform duration-(--dur-quick) group-open:rotate-180 motion-reduce:transition-none"
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="border-t border-line px-6 py-6">{children}</div>
    </details>
  );
}

/** Scrolls to a field by its data path and focuses its first control. */
export function focusField(path: string) {
  const parts = path.split(".");
  for (let n = parts.length; n > 0; n--) {
    const el = document.querySelector<HTMLElement>(`[data-path="${CSS.escape(parts.slice(0, n).join("."))}"]`);
    if (el) {
      for (let d = el.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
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
      <Btn aria-expanded={open} aria-label={label} title={label} onClick={() => setOpen((o) => !o)} className="w-11 px-0!">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
          <circle cx="3.5" cy="8" r="1.4" fill="currentColor" />
          <circle cx="8" cy="8" r="1.4" fill="currentColor" />
          <circle cx="12.5" cy="8" r="1.4" fill="currentColor" />
        </svg>
      </Btn>
      {open ? (
        <ul className="absolute right-0 z-40 mt-2 w-72 rounded-[14px] border border-line bg-surface p-1.5 shadow-float">
          {visible.map((action, i) => (
            <li key={action.label} className={action.danger && !visible[i - 1]?.danger && i > 0 ? "mt-1.5 border-t border-line pt-1.5" : ""}>
              <button
                type="button"
                aria-disabled={action.disabledReason ? true : undefined}
                onClick={() => {
                  if (action.disabledReason) return;
                  setOpen(false);
                  action.onSelect();
                }}
                className={cx(
                  "flex w-full flex-col items-start rounded-[10px] px-3.5 py-2.5 text-left text-step-0 hover:bg-(--cms-hover) focus-visible:bg-(--cms-hover)",
                  action.danger && !action.disabledReason ? "text-danger" : "",
                  action.disabledReason ? "cursor-not-allowed" : "",
                )}
              >
                <span className={cx("font-semibold", action.disabledReason ? "text-muted" : "")}>{action.label}</span>
                {action.disabledReason ? <span className="text-[0.8125rem] leading-snug text-muted">{action.disabledReason}</span> : null}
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
      description="A copy is kept each time you publish. Restoring one puts it in your draft; publish to make it live."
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
      <div className="overflow-hidden rounded-[8px] border border-line bg-surface">
        <div className="aspect-[1200/630] w-full bg-mist">
          {media?.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of a CMS image as it will be shared.
            <img src={media.url} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center px-4 text-center text-[0.8125rem] text-muted">
              No image chosen: the site&apos;s default is used.
            </div>
          )}
        </div>
        <div className="flex flex-col gap-0.5 border-t border-line bg-paper px-3 py-2">
          <span className="truncate text-[0.8125rem] text-muted">{host}</span>
          <span className="line-clamp-2 text-step-0 font-semibold leading-snug">{title || "Untitled"}</span>
          <span className="line-clamp-2 text-step--1 text-muted">{description || "No description yet."}</span>
        </div>
      </div>
      <figcaption className="text-[0.8125rem] text-muted">Roughly how a shared link looks on WhatsApp, X and Facebook.</figcaption>
    </figure>
  );
}
