"use client";

import { UPLOAD_LIMITS, type Media, type MediaKind } from "@create/contract";
import { useEffect, useState } from "react";
import { mediaApi } from "@/lib/api-client";
import { cx } from "@/components/ui/cx";

export const KIND_LABELS: Record<MediaKind, string> = { image: "Image", document: "PDF document", video: "Video" };
export const KIND_PLURAL: Record<MediaKind, string> = { image: "Images", document: "Documents", video: "Videos" };

export const ALT_WHY =
  "Describe what the image shows, in a sentence. Blind and low-vision visitors hear this read aloud, and it appears if the image can't load.";

const ACCEPT_ALL = Object.values(UPLOAD_LIMITS)
  .flatMap((l) => l.mimes)
  .join(",");

export function acceptFor(kind?: MediaKind): string {
  return kind ? UPLOAD_LIMITS[kind].mimes.join(",") : ACCEPT_ALL;
}

function kindOfMime(mime: string): MediaKind | null {
  for (const [kind, limits] of Object.entries(UPLOAD_LIMITS) as [MediaKind, (typeof UPLOAD_LIMITS)[MediaKind]][]) {
    if ((limits.mimes as readonly string[]).includes(mime)) return kind;
  }
  return null;
}

/** Checks a file before uploading. Returns a plain-language problem, or null if fine. */
export function checkFile(file: File, only?: MediaKind): string | null {
  if (file.type === "image/svg+xml") return `${file.name}: SVG images can't be uploaded. Save it as PNG or JPEG first.`;
  const kind = kindOfMime(file.type);
  if (!kind) return `${file.name}: this type of file isn't supported. Use JPEG, PNG, WebP or AVIF images, PDF documents, or MP4/WebM videos.`;
  if (only && kind !== only) return `${file.name}: choose ${KIND_LABELS[only].toLowerCase()} file here.`;
  const max = UPLOAD_LIMITS[kind].maxBytes;
  if (file.size > max) {
    return `${file.name} is ${(file.size / 1048576).toFixed(1)} MB. ${KIND_PLURAL[kind]} can be up to ${max / 1048576} MB.`;
  }
  return null;
}

export function needsAlt(media: Pick<Media, "kind" | "alt">): boolean {
  return media.kind === "image" && media.alt.trim().length === 0;
}

type ThumbMedia = Pick<Media, "url" | "kind" | "alt" | "originalFilename" | "mime"> & Partial<Pick<Media, "width" | "height">>;

/**
 * A file's preview. `fit="auto"` crops near-square images to fill the frame and
 * shows wide or tall ones (logos, banners) whole, so nothing important is cut.
 */
export function MediaThumb({ media, className, fit = "cover" }: { media: ThumbMedia; className?: string; fit?: "cover" | "contain" | "auto" }) {
  if (media.kind === "image") {
    const ratio = media.width && media.height ? media.width / media.height : 1;
    const contain = fit === "contain" || (fit === "auto" && (ratio > 1.3 || ratio < 0.77));
    return (
      // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails come straight from the API; next/image adds nothing here.
      <img
        src={media.url}
        alt={media.alt}
        loading="lazy"
        decoding="async"
        className={cx("size-full", contain ? "object-contain p-[8%]" : "object-cover", className)}
      />
    );
  }
  const label = media.kind === "document" ? "PDF" : "Video";
  return (
    <div className={cx("flex size-full flex-col items-center justify-center gap-2 bg-(--tint-neutral) text-muted", className)}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-9">
        {media.kind === "document" ? (
          <path d="M6 2.75h8.5L19 7.25v14H6zM14 2.75v4.75h5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        ) : (
          <>
            <rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="m10 9.25 5 2.75-5 2.75z" fill="currentColor" />
          </>
        )}
      </svg>
      <span className="text-xs font-bold text-night">{label}</span>
    </div>
  );
}

const cache = new Map<string, Promise<Media>>();

export function invalidateMedia(id: string) {
  cache.delete(id);
}

/** Looks up one media item by id, sharing requests across the page. */
export function useMediaItem(id: string | null | undefined) {
  const [state, setState] = useState<{ id: string; media: Media | null; missing: boolean } | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    let promise = cache.get(id);
    if (!promise) {
      promise = mediaApi.get(id);
      cache.set(id, promise);
    }
    promise.then(
      (media) => alive && setState({ id, media, missing: false }),
      () => {
        cache.delete(id);
        if (alive) setState({ id, media: null, missing: true });
      },
    );
    return () => {
      alive = false;
    };
  }, [id]);
  if (!id || state?.id !== id) return { media: null, missing: false, loading: Boolean(id) };
  return { media: state.media, missing: state.missing, loading: false };
}

export function rememberMedia(media: Media) {
  cache.set(media.id, Promise.resolve(media));
}
