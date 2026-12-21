"use client";

import type { Media, MediaKind } from "@create/contract";
import { useId, useState, type ReactNode } from "react";
import { mediaApi, messageOf } from "@/lib/api-client";
import { Dialog } from "../dialog";
import { FieldError, FieldShell, TextArea } from "../fields";
import { Btn, Notice } from "../ui";
import { MediaBrowser } from "./media-browser";
import { ALT_WHY, KIND_LABELS, MediaThumb, needsAlt, rememberMedia, useMediaItem } from "./media-shared";

/** Dialog to choose (or upload) a file. Images must have a description before they can be used. */
export function MediaPickerDialog({
  open,
  onClose,
  kind,
  selectedId,
  onPick,
  title,
}: {
  open: boolean;
  onClose: () => void;
  kind?: MediaKind;
  selectedId?: string | null;
  onPick: (media: Media) => void;
  title: string;
}) {
  const [pending, setPending] = useState<Media | null>(null);

  const choose = (media: Media) => {
    if (needsAlt(media)) {
      setPending(media);
      return;
    }
    onPick(media);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        setPending(null);
        onClose();
      }}
      title={title}
      description={kind ? `Showing ${KIND_LABELS[kind].toLowerCase()} files only.` : undefined}
      size="xl"
    >
      {pending ? (
        <AltPrompt
          media={pending}
          onCancel={() => setPending(null)}
          onSaved={(media) => {
            setPending(null);
            onPick(media);
            onClose();
          }}
        />
      ) : (
        <MediaBrowser
          kind={kind}
          selectedId={selectedId}
          onChoose={choose}
          chooseLabel={() => (kind === "image" || !kind ? "Use this file" : `Use this ${KIND_LABELS[kind].toLowerCase()}`)}
          pageSize={20}
        />
      )}
    </Dialog>
  );
}

function AltPrompt({ media, onCancel, onSaved }: { media: Media; onCancel: () => void; onSaved: (media: Media) => void }) {
  const [alt, setAlt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (alt.trim().length < 3) {
      setError("Write a short description of what the image shows");
      return;
    }
    setSaving(true);
    try {
      const updated = await mediaApi.update(media.id, { alt: alt.trim() });
      rememberMedia(updated);
      onSaved(updated);
    } catch (e) {
      setError(messageOf(e));
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,18rem)_1fr]">
      <div className="aspect-[4/3] overflow-hidden border border-line bg-mist">
        <MediaThumb media={media} className="object-contain" />
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Notice tone="warn">
          <p className="font-semibold">This image needs a description before you can use it.</p>
          <p>{ALT_WHY}</p>
        </Notice>
        <TextArea
          label="Image description (alt text)"
          help="For example: “Students from Bibiani SHS testing a line-following robot.” Don't start with “Image of”."
          value={alt}
          onValue={(v) => {
            setAlt(v);
            setError(null);
          }}
          max={300}
          rows={3}
          error={error}
          autoFocus
        />
        <div className="flex flex-wrap gap-2">
          <Btn type="submit" variant="primary" loading={saving}>
            Save description and use image
          </Btn>
          <Btn onClick={onCancel}>Back to files</Btn>
        </div>
      </form>
    </div>
  );
}

function SelectedMedia({ id, onMissing }: { id: string; onMissing?: ReactNode }) {
  const { media, missing } = useMediaItem(id);
  if (missing) return <>{onMissing ?? <FieldError message="That file no longer exists in the media library. Choose another." />}</>;
  if (!media) return <div className="h-20 w-28 animate-pulse bg-mist motion-reduce:animate-none" />;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="block h-20 w-28 shrink-0 overflow-hidden border border-line bg-mist">
        <MediaThumb media={media} />
      </span>
      <span className="min-w-0 text-step--1">
        <span className="block truncate font-semibold">{media.originalFilename || media.key}</span>
        {media.kind === "image" ? (
          <span className="line-clamp-2 text-muted">{media.alt ? `Description: ${media.alt}` : "No description yet"}</span>
        ) : null}
      </span>
    </div>
  );
}

/** A single file field: shows the current file with Change / Remove. */
export function MediaField({
  label,
  help,
  kind,
  value,
  onValue,
  error,
  readOnly,
  required,
}: {
  label: ReactNode;
  help?: ReactNode;
  kind?: MediaKind;
  value: string | null;
  onValue: (id: string | null) => void;
  error?: string | null;
  readOnly?: boolean;
  required?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const noun = kind ? KIND_LABELS[kind].toLowerCase() : "file";
  return (
    <FieldShell id={id} as="fieldset" label={label} help={help} error={error} required={required}>
      <div className="flex flex-wrap items-center gap-3 border border-dashed border-control bg-paper p-3">
        {value ? <SelectedMedia id={value} /> : <span className="text-step--1 text-muted">No {noun} chosen</span>}
        {readOnly ? null : (
          <div className="ml-auto flex gap-2">
            <Btn size="sm" onClick={() => setOpen(true)}>
              {value ? `Change ${noun}` : `Choose ${noun}`}
            </Btn>
            {value ? (
              <Btn size="sm" variant="quiet" onClick={() => onValue(null)}>
                Remove
              </Btn>
            ) : null}
          </div>
        )}
      </div>
      <MediaPickerDialog
        open={open}
        onClose={() => setOpen(false)}
        kind={kind}
        selectedId={value}
        onPick={(m) => onValue(m.id)}
        title={`Choose ${noun}`}
      />
    </FieldShell>
  );
}

/** An ordered list of files (gallery). Reorder with buttons, not drag. */
export function MediaListField({
  label,
  help,
  kind,
  value,
  onValue,
  error,
  readOnly,
  max = 24,
}: {
  label: ReactNode;
  help?: ReactNode;
  kind?: MediaKind;
  value: string[];
  onValue: (ids: string[]) => void;
  error?: string | null;
  readOnly?: boolean;
  max?: number;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const move = (from: number, to: number) => {
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onValue(next);
  };
  return (
    <FieldShell id={id} as="fieldset" label={label} help={help} error={error}>
      {value.length ? (
        <ol className="flex flex-col gap-2">
          {value.map((mediaId, i) => (
            <li key={mediaId} className="flex flex-wrap items-center gap-2 border border-line bg-surface p-2">
              <span className="w-6 text-center text-step--1 font-semibold text-muted">{i + 1}</span>
              <SelectedMedia id={mediaId} />
              {readOnly ? null : (
                <div className="ml-auto flex gap-1">
                  <Btn size="sm" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move file ${i + 1} up`}>
                    Up
                  </Btn>
                  <Btn size="sm" onClick={() => move(i, i + 1)} disabled={i === value.length - 1} aria-label={`Move file ${i + 1} down`}>
                    Down
                  </Btn>
                  <Btn size="sm" variant="quiet" onClick={() => onValue(value.filter((_, j) => j !== i))} aria-label={`Remove file ${i + 1}`}>
                    Remove
                  </Btn>
                </div>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-step--1 text-muted">No files yet.</p>
      )}
      {readOnly || value.length >= max ? null : (
        <div>
          <Btn size="sm" onClick={() => setOpen(true)}>
            Add file
          </Btn>
        </div>
      )}
      <MediaPickerDialog
        open={open}
        onClose={() => setOpen(false)}
        kind={kind}
        onPick={(m) => {
          if (!value.includes(m.id)) onValue([...value, m.id]);
        }}
        title="Add a file"
      />
    </FieldShell>
  );
}
