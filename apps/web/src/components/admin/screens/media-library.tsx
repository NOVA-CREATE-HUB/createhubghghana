"use client";

import type { Media, MediaDetail } from "@create/contract";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { ApiClientError, mediaApi, messageOf } from "@/lib/api-client";
import { useConfirm } from "../dialog";
import { FieldError, TextArea, TextInput, Toggle } from "../fields";
import { MediaBrowser } from "../media/media-browser";
import { acceptFor, checkFile, invalidateMedia, KIND_LABELS, MediaThumb, rememberMedia } from "../media/media-shared";
import { useSession, WHY_NOT } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, formatBytes, formatDateTime, LoadingBlock, Notice, PageHeader } from "../ui";
import { InfoTip } from "./list-kit";

export function MediaLibraryScreen() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  return (
    <>
      <PageHeader title="Media library" description="Photos, logos, PDFs and videos you can use anywhere on the site." />
      <MediaBrowser
        onChoose={(m) => setOpenId(m.id)}
        chooseLabel={() => "Edit details"}
        refreshKey={refresh}
        uploaderOpen
        title="All files"
      />
      <MediaDetailDrawer
        id={openId}
        onClose={() => setOpenId(null)}
        onChanged={() => setRefresh((n) => n + 1)}
      />
    </>
  );
}

/**
 * Right-hand drawer on the native <dialog>: the browser traps focus, Escape
 * closes it and focus returns to the file that opened it.
 */
function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    if (!dialog.open) {
      opener.current = document.activeElement;
      dialog.showModal();
    }
    return () => {
      if (!dialog.open) return;
      dialog.close();
      if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cx(
        "m-0 ml-auto h-dvh max-h-dvh w-full max-w-[27.5rem] border-0 border-l border-[#E4E1D8] bg-surface p-0 text-night shadow-float backdrop:bg-night/40",
        "transition-[translate,opacity] duration-(--dur-base) ease-(--ease-out) starting:translate-x-6 starting:opacity-0 motion-reduce:transition-none",
      )}
    >
      {open ? (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-[#E4E1D8] px-7 py-5">
            <h2 id={titleId} className="font-display text-[22px] leading-tight font-bold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 flex size-10 items-center justify-center rounded-full text-muted hover:bg-[#F1EFE8] hover:text-night"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5">
                <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}

type Form = { alt: string; caption: string; credit: string; licence: string; folder: string; tags: string; isDemo: boolean };

const toForm = (m: Media): Form => ({
  alt: m.alt,
  caption: m.caption,
  credit: m.credit,
  licence: m.licence,
  folder: m.folder,
  tags: m.tags.join(", "),
  isDemo: m.isDemo,
});

function MediaDetailDrawer({ id, onClose, onChanged }: { id: string | null; onClose: () => void; onChanged: () => void }) {
  return (
    <Drawer open={id !== null} onClose={onClose} title="File details">
      {id ? <MediaDetailLoader key={id} id={id} onClose={onClose} onChanged={onChanged} /> : null}
    </Drawer>
  );
}

function MediaDetailLoader({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const fetchDetail = useCallback(() => mediaApi.get(id), [id]);
  const { data: detail, error, setData: setDetail } = useResource<MediaDetail>(fetchDetail);
  return (
    <>
      {error ? (
        <div className="p-6">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}
      {!detail && !error ? (
        <div className="px-6">
          <LoadingBlock />
        </div>
      ) : null}
      {detail ? (
        <MediaDetailBody
          key={detail.id + detail.updatedAt}
          detail={detail}
          onUpdated={(m) => {
            setDetail({ ...detail, ...m });
            onChanged();
          }}
          onDeleted={() => {
            onChanged();
            onClose();
          }}
        />
      ) : null}
    </>
  );
}

function MediaDetailBody({
  detail,
  onUpdated,
  onDeleted,
}: {
  detail: MediaDetail;
  onUpdated: (m: Media) => void;
  onDeleted: () => void;
}) {
  const { can } = useSession();
  const toast = useToast();
  const confirm = useConfirm();
  const [form, setForm] = useState<Form>(() => toForm(detail));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const canEdit = can("media.upload");
  const isImage = detail.kind === "image";
  const formId = useId();

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (isImage && form.alt.trim().length < 3) {
      setErrors({ alt: "Describe what the image shows. It's needed before the image can be used." });
      return;
    }
    setSaving(true);
    try {
      const updated = await mediaApi.update(detail.id, {
        alt: form.alt,
        caption: form.caption,
        credit: form.credit,
        licence: form.licence,
        folder: form.folder,
        tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
        isDemo: form.isDemo,
      });
      rememberMedia(updated);
      onUpdated(updated);
      setErrors({});
      toast.success("Saved");
    } catch (e) {
      if (e instanceof ApiClientError) setErrors(e.fields);
      toast.error(messageOf(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete “${detail.originalFilename}”?`,
      body: "The file is removed from the library and can't be recovered.",
      confirmLabel: `Delete “${detail.originalFilename}”`,
      danger: true,
    });
    if (!ok) return;
    try {
      await mediaApi.remove(detail.id);
      invalidateMedia(detail.id);
      toast.success("Deleted");
      onDeleted();
    } catch (e) {
      toast.error(messageOf(e));
    }
  };

  const inUse = detail.usage.length > 0;
  let deleteReason: string | null = null;
  if (!can("media.delete")) deleteReason = "Only editors and admins can delete files.";
  else if (inUse) deleteReason = "This file is in use. Remove it from the places listed under “Where it's used” first.";

  return (
    <>
      <form
        id={formId}
        className="min-h-0 flex-1 overflow-y-auto px-7 py-6"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="aspect-[16/10] overflow-hidden rounded-[12px] border border-[#E4E1D8] bg-surface">
          <MediaThumb media={detail} fit="contain" />
        </div>
        <p className="mt-4 truncate text-[16px] font-semibold" title={detail.originalFilename}>
          {detail.originalFilename}
        </p>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[14px]">
          <dt className="text-muted">Type</dt>
          <dd>{KIND_LABELS[detail.kind]}</dd>
          <dt className="text-muted">Size</dt>
          <dd className="tabular-nums">
            {formatBytes(detail.size)}
            {detail.width ? `, ${detail.width} × ${detail.height} px` : ""}
          </dd>
          <dt className="text-muted">Uploaded</dt>
          <dd>{formatDateTime(detail.createdAt)}</dd>
        </dl>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[15px]">
          <a href={detail.url} target="_blank" rel="noreferrer" className="font-semibold text-teal-ink underline underline-offset-2">
            Open the file<span className="sr-only"> (opens in a new tab)</span>
          </a>
          {canEdit ? <ReplaceFile media={detail} onReplaced={onUpdated} /> : null}
        </div>

        <div className="mt-6 flex flex-col gap-5 border-t border-[#E4E1D8] pt-6">
          {isImage ? (
            <TextArea
              label="Image description (alt text)"
              help="Read aloud to blind visitors. One plain sentence."
              value={form.alt}
              onValue={(v) => set("alt", v)}
              max={300}
              rows={2}
              readOnly={!canEdit}
              error={errors.alt}
            />
          ) : null}
          <TextInput label="Caption" value={form.caption} onValue={(v) => set("caption", v)} maxLength={500} readOnly={!canEdit} error={errors.caption} placeholder="Shown under the image" />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Credit" value={form.credit} onValue={(v) => set("credit", v)} maxLength={200} readOnly={!canEdit} error={errors.credit} placeholder="Photographer or maker" />
            <TextInput label="Licence" value={form.licence} onValue={(v) => set("licence", v)} maxLength={200} readOnly={!canEdit} error={errors.licence} placeholder="e.g. CC BY 4.0" />
          </div>
          <details className="group rounded-[10px] border border-[#E4E1D8]" open={Boolean(errors.folder || errors.tags) || undefined}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-[10px] px-4 py-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
              Folder, tags and sample flag
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none">
                <path d="M4 6.5 8 10l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <div className="flex flex-col gap-5 border-t border-[#E4E1D8] px-4 py-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="Folder" value={form.folder} onValue={(v) => set("folder", v)} maxLength={80} readOnly={!canEdit} error={errors.folder} placeholder="e.g. CHSSET 2026" />
                <TextInput label="Tags" value={form.tags} onValue={(v) => set("tags", v)} readOnly={!canEdit} error={errors.tags} placeholder="Separate with commas" />
              </div>
              <Toggle label="Sample content" help="Placeholder, not real CREATE Hub material." checked={form.isDemo} onChecked={(v) => set("isDemo", v)} disabled={!canEdit} />
            </div>
          </details>
        </div>

        <section aria-labelledby={`${formId}-usage`} className="mt-6 border-t border-[#E4E1D8] pt-6">
          <h3 id={`${formId}-usage`} className="font-body text-[15px] font-bold">
            Where it&apos;s used
          </h3>
          {inUse ? (
            <ul className="mt-2 flex flex-col gap-1.5 text-[15px]">
              {detail.usage.map((u) => (
                <li key={`${u.entity}-${u.id}`}>
                  <Link href={u.adminPath} className="text-teal-ink underline underline-offset-2">
                    {u.title || u.type}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[15px] text-muted">Not used anywhere yet.</p>
          )}
        </section>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E1D8] bg-[#FAF9F5] px-7 py-4">
        {canEdit ? (
          <Btn type="submit" form={formId} variant="primary" loading={saving}>
            Save details
          </Btn>
        ) : (
          <p className="text-[14px] text-muted">{WHY_NOT.viewOnly}</p>
        )}
        <div className="flex items-center gap-1">
          {deleteReason ? <InfoTip label="Why can't I delete this file?" align="right">{deleteReason}</InfoTip> : null}
          <Btn
            variant="danger"
            onClick={() => void remove()}
            aria-disabled={deleteReason ? true : undefined}
            disabled={Boolean(deleteReason)}
          >
            Delete file
          </Btn>
        </div>
      </div>
    </>
  );
}

function ReplaceFile({ media, onReplaced }: { media: Media; onReplaced: (m: Media) => void }) {
  const id = useId();
  const toast = useToast();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const replace = async (file: File | undefined) => {
    if (!file) return;
    const problem = checkFile(file, media.kind);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setProgress(0);
    try {
      const updated = await mediaApi.replace(media.id, file, setProgress);
      rememberMedia(updated);
      onReplaced(updated);
      toast.success("File replaced. Everywhere it's used now shows the new one.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="w-fit cursor-pointer font-semibold text-teal-ink underline underline-offset-2">
        Replace with a new {KIND_LABELS[media.kind].toLowerCase()} file
      </label>
      <input id={id} type="file" accept={acceptFor(media.kind)} className="sr-only" onChange={(e) => void replace(e.target.files?.[0])} />
      {progress !== null ? <progress max={1} value={progress} aria-label="Uploading the replacement" className="h-1.5 w-full accent-teal-ink" /> : null}
      {error ? <FieldError message={error} /> : null}
    </div>
  );
}
