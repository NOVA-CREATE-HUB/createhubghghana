"use client";

import type { Media, MediaKind } from "@create/contract";
import { useId, useRef, useState, type DragEvent } from "react";
import { mediaApi, messageOf } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";
import { FieldError } from "../fields";
import { Spinner } from "../ui";
import { acceptFor, checkFile, KIND_LABELS, rememberMedia } from "./media-shared";

type Job = { key: string; name: string; progress: number; error?: string; done?: boolean };

/**
 * Drag-and-drop or "Choose files" upload, several at once, each with its own
 * progress bar. Files are checked in the browser first (type, size) so people
 * get a plain answer before waiting for an upload.
 */
export function Uploader({
  kind,
  folder,
  isDemo,
  onUploaded,
  compact,
}: {
  kind?: MediaKind;
  folder?: string;
  isDemo?: boolean;
  onUploaded: (items: Media[]) => void;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [over, setOver] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);

  const update = (key: string, patch: Partial<Job>) =>
    setJobs((all) => all.map((j) => (j.key === key ? { ...j, ...patch } : j)));

  const start = async (files: File[]) => {
    if (!files.length) return;
    const stamp = Date.now();
    const queued = files.map((file, i) => ({ file, key: `${stamp}-${i}`, problem: checkFile(file, kind) }));
    setJobs((all) => [
      ...all.filter((j) => !j.done),
      ...queued.map(({ file, key, problem }) => ({ key, name: file.name, progress: 0, error: problem ?? undefined })),
    ]);
    const uploaded: Media[] = [];
    for (const { file, key, problem } of queued) {
      if (problem) continue;
      try {
        const media = await mediaApi.upload(file, { folder, isDemo }, (p) => update(key, { progress: p }));
        rememberMedia(media);
        uploaded.push(media);
        update(key, { progress: 1, done: true });
      } catch (error) {
        update(key, { error: messageOf(error) });
      }
    }
    if (uploaded.length) onUploaded(uploaded);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void start(Array.from(event.dataTransfer.files));
  };

  const what = kind ? `${KIND_LABELS[kind].toLowerCase()} files` : "images, PDFs or videos";

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cx(
          "flex flex-col items-center justify-center gap-2 border-2 border-dashed text-center transition-colors",
          compact ? "px-4 py-4" : "px-6 py-8",
          over ? "border-teal-ink bg-lagoon" : "border-control bg-surface",
        )}
      >
        <p className="font-semibold">Drag {what} here</p>
        <p className="text-step--1 text-muted">
          or{" "}
          <label htmlFor={inputId} className="cursor-pointer font-semibold text-teal-ink underline underline-offset-2">
            choose files from your device
          </label>
          . Images up to 10 MB, PDFs up to 20 MB, videos up to 50 MB.
        </p>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={acceptFor(kind)}
          className="sr-only"
          onChange={(e) => {
            void start(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </div>
      {jobs.length ? (
        <ul className="flex flex-col gap-1.5" aria-label="Uploads">
          {jobs.map((job) => (
            <li key={job.key} className="border border-line bg-surface px-3 py-2 text-step--1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{job.name}</span>
                <UploadStatus job={job} />
              </div>
              {!job.error && !job.done ? (
                <progress
                  className="mt-1.5 h-1.5 w-full accent-teal-ink"
                  max={1}
                  value={job.progress}
                  aria-label={`Uploading ${job.name}`}
                />
              ) : null}
              {job.error ? <FieldError message={job.error} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function UploadStatus({ job }: { job: Job }) {
  if (job.error) return <span className="shrink-0 font-semibold text-danger">Not uploaded</span>;
  if (job.done) return <span className="shrink-0 font-semibold text-teal-ink">Uploaded</span>;
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-muted">
      <Spinner className="size-3.5" />
      {Math.round(job.progress * 100)}%
    </span>
  );
}
