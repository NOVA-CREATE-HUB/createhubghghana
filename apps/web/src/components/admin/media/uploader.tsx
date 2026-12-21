"use client";

import { UPLOAD_LIMITS, type Media, type MediaKind } from "@create/contract";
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

  const what = kind ? `${KIND_LABELS[kind].toLowerCase()} files` : "files";
  const limits = kind
    ? `Up to ${UPLOAD_LIMITS[kind].maxBytes / 1048576} MB each`
    : "Images up to 10 MB, PDFs 20 MB, videos 50 MB";

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={cx(
          "flex items-center gap-4 rounded-[12px] border border-dashed px-6 transition-colors duration-(--dur-quick) motion-reduce:transition-none",
          compact ? "py-4" : "py-6",
          over ? "border-teal-ink bg-[#E3F2EE]" : "border-[#B9B4A6] bg-surface",
        )}
      >
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#E3F2EE] text-teal-ink">
          <svg viewBox="0 0 16 16" className="size-5">
            <path d="M8 11V3M4.75 6.25 8 3l3.25 3.25M3 13h10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="min-w-0 flex-1 text-[15px]">
          <p className="font-semibold">
            Drop {what} here or{" "}
            <label htmlFor={inputId} className="cursor-pointer text-teal-ink underline underline-offset-2 hover:decoration-2">
              choose files
            </label>
          </p>
          <p className="mt-0.5 text-[14px] text-muted">{limits}</p>
        </div>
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
        <ul className="flex flex-col divide-y divide-[#EFEDE6] rounded-[12px] border border-[#E4E1D8] bg-surface" aria-label="Uploads">
          {jobs.map((job) => (
            <li key={job.key} className="px-5 py-3 text-[15px]">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold">{job.name}</span>
                <UploadStatus job={job} />
              </div>
              {!job.error && !job.done ? (
                <progress
                  className="mt-2 h-1.5 w-full accent-teal-ink"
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
  if (job.error) return <span className="shrink-0 text-[14px] font-semibold text-danger">Not uploaded</span>;
  if (job.done) return <span className="shrink-0 text-[14px] font-semibold text-teal-ink">Uploaded</span>;
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-[14px] text-muted tabular-nums">
      <Spinner className="size-3.5" />
      {Math.round(job.progress * 100)}%
    </span>
  );
}
