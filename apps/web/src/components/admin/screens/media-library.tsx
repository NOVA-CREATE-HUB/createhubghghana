"use client";

import type { Media, MediaDetail } from "@create/contract";
import Link from "next/link";
import { useCallback, useId, useState } from "react";
import { ApiClientError, mediaApi, messageOf } from "@/lib/api-client";
import { Dialog, useConfirm } from "../dialog";
import { FieldError, TextArea, TextInput, Toggle } from "../fields";
import { MediaBrowser } from "../media/media-browser";
import { acceptFor, ALT_WHY, checkFile, invalidateMedia, KIND_LABELS, MediaThumb, rememberMedia } from "../media/media-shared";
import { useSession, WHY_NOT } from "../session";
import { useToast } from "../toast";
import { useResource } from "../use-resource";
import { Btn, formatBytes, formatDateTime, LoadingBlock, Notice, PageHeader } from "../ui";

export function MediaLibraryScreen() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  return (
    <>
      <PageHeader
        title="Media library"
        description="Photos, logos, PDFs and videos. Upload once, then use them anywhere on the site."
      />
      <MediaBrowser
        onChoose={(m) => setOpenId(m.id)}
        chooseLabel={() => "Edit details"}
        refreshKey={refresh}
        uploaderOpen
      />
      <MediaDetailDialog
        id={openId}
        onClose={() => setOpenId(null)}
        onChanged={() => setRefresh((n) => n + 1)}
      />
    </>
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

function MediaDetailDialog({ id, onClose, onChanged }: { id: string | null; onClose: () => void; onChanged: () => void }) {
  return (
    <Dialog open={id !== null} onClose={onClose} title="File details" size="lg">
      {id ? <MediaDetailLoader key={id} id={id} onClose={onClose} onChanged={onChanged} /> : null}
    </Dialog>
  );
}

function MediaDetailLoader({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const fetchDetail = useCallback(() => mediaApi.get(id), [id]);
  const { data: detail, error, setData: setDetail } = useResource<MediaDetail>(fetchDetail);
  return (
    <>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {!detail && !error ? <LoadingBlock /> : null}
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
  else if (inUse) deleteReason = "This file is in use. Remove it from the places listed above first.";

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col gap-3">
        <div className="aspect-[4/3] overflow-hidden border border-line bg-mist">
          <MediaThumb media={detail} className="object-contain" />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-step--1">
          <dt className="text-muted">Type</dt>
          <dd>{KIND_LABELS[detail.kind]}</dd>
          <dt className="text-muted">Size</dt>
          <dd>
            {formatBytes(detail.size)}
            {detail.width ? ` · ${detail.width} × ${detail.height} px` : ""}
          </dd>
          <dt className="text-muted">Uploaded</dt>
          <dd>{formatDateTime(detail.createdAt)}</dd>
        </dl>
        <a href={detail.url} target="_blank" rel="noreferrer" className="text-step--1 text-teal-ink underline underline-offset-2">
          Open the file<span className="sr-only"> (opens in a new tab)</span>
        </a>
        {canEdit ? <ReplaceFile media={detail} onReplaced={onUpdated} /> : null}
        <section aria-labelledby="usage-title" className="border-t border-line pt-3">
          <h3 id="usage-title" className="font-body font-bold">
            Where it&apos;s used
          </h3>
          {inUse ? (
            <ul className="mt-1 flex flex-col gap-1 text-step--1">
              {detail.usage.map((u) => (
                <li key={`${u.entity}-${u.id}`}>
                  <Link href={u.adminPath} className="text-teal-ink underline underline-offset-2">
                    {u.title || u.type}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-step--1 text-muted">Not used anywhere yet.</p>
          )}
        </section>
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {isImage ? (
          <TextArea
            label="Image description (alt text)"
            help={ALT_WHY}
            value={form.alt}
            onValue={(v) => set("alt", v)}
            max={300}
            rows={2}
            readOnly={!canEdit}
            error={errors.alt}
          />
        ) : null}
        <TextInput label="Caption" help="Shown under the image where the layout allows." value={form.caption} onValue={(v) => set("caption", v)} max={500} readOnly={!canEdit} error={errors.caption} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Credit" help="Who made it, e.g. the photographer." value={form.credit} onValue={(v) => set("credit", v)} max={200} readOnly={!canEdit} error={errors.credit} />
          <TextInput label="Licence" help="e.g. “Owned by CREATE Hub” or “CC BY 4.0”." value={form.licence} onValue={(v) => set("licence", v)} max={200} readOnly={!canEdit} error={errors.licence} />
          <TextInput label="Folder" help="Group related files, e.g. “CHSSET 2026”." value={form.folder} onValue={(v) => set("folder", v)} max={80} readOnly={!canEdit} error={errors.folder} />
          <TextInput label="Tags" help="Separate tags with commas." value={form.tags} onValue={(v) => set("tags", v)} readOnly={!canEdit} error={errors.tags} />
        </div>
        <Toggle label="Sample content" help="Placeholder files that aren't real CREATE Hub material." checked={form.isDemo} onChecked={(v) => set("isDemo", v)} disabled={!canEdit} />
        <div className="flex flex-wrap items-start justify-between gap-3 border-t border-line pt-4">
          {canEdit ? (
            <Btn type="submit" variant="primary" loading={saving}>
              Save details
            </Btn>
          ) : (
            <p className="text-step--1 text-muted">{WHY_NOT.viewOnly}</p>
          )}
          <div className="flex max-w-xs flex-col items-end gap-1">
            <Btn variant="danger" onClick={() => void remove()} aria-disabled={deleteReason ? true : undefined} disabled={Boolean(deleteReason)}>
              Delete file
            </Btn>
            {deleteReason ? <p className="text-right text-step--1 text-muted">{deleteReason}</p> : null}
          </div>
        </div>
      </form>
    </div>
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
    <div className="flex flex-col gap-1 text-step--1">
      <label htmlFor={id} className="w-fit cursor-pointer font-semibold text-teal-ink underline underline-offset-2">
        Replace with a new {KIND_LABELS[media.kind].toLowerCase()} file
      </label>
      <input id={id} type="file" accept={acceptFor(media.kind)} className="sr-only" onChange={(e) => void replace(e.target.files?.[0])} />
      <span className="text-muted">Keeps the description and every place it&apos;s used.</span>
      {progress !== null ? <progress max={1} value={progress} aria-label="Uploading the replacement" className="h-1.5 w-full" /> : null}
      {error ? <FieldError message={error} /> : null}
    </div>
  );
}
