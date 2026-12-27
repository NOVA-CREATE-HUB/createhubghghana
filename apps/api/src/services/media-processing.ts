import { UPLOAD_LIMITS, type MediaKind } from "@create/contract";
import sharp from "sharp";
import { ApiError } from "../lib/errors";

export interface Sniffed {
  mime: string;
  kind: MediaKind;
}

const ascii = (bytes: Uint8Array, start: number, end: number) => Buffer.from(bytes.subarray(start, end)).toString("latin1");

function sniffIsoBmff(bytes: Uint8Array): Sniffed | null {
  if (ascii(bytes, 4, 8) !== "ftyp") return null;
  const brands = ascii(bytes, 8, Math.min(bytes.length, 64));
  if (brands.startsWith("avif") || brands.startsWith("avis")) return { mime: "image/avif", kind: "image" };
  if (/^(heic|heix|mif1|msf1)/.test(brands)) return null;
  return { mime: "video/mp4", kind: "video" };
}

/** Identifies the file from its bytes. The browser-supplied type and extension are ignored. */
export function sniff(bytes: Uint8Array): Sniffed | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", kind: "image" };
  if (ascii(bytes, 0, 8) === "\x89PNG\r\n\x1a\n") return { mime: "image/png", kind: "image" };
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return { mime: "image/webp", kind: "image" };
  if (ascii(bytes, 0, 5) === "%PDF-") return { mime: "application/pdf", kind: "document" };
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return ascii(bytes, 0, 64).includes("webm") ? { mime: "video/webm", kind: "video" } : null;
  }
  return sniffIsoBmff(bytes);
}

function looksLikeSvg(bytes: Uint8Array): boolean {
  const head = ascii(bytes, 0, Math.min(bytes.length, 512)).trimStart().toLowerCase();
  return head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"));
}

const MB = 1024 * 1024;

export function identify(bytes: Uint8Array): Sniffed {
  if (looksLikeSvg(bytes)) {
    throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "SVG files aren't accepted. Upload a PNG, JPEG, WebP or AVIF instead.");
  }
  const sniffed = sniff(bytes);
  if (!sniffed) {
    throw new ApiError(
      "UNSUPPORTED_MEDIA_TYPE",
      "This file type isn't supported. Use JPEG, PNG, WebP or AVIF images, PDF documents, or MP4/WebM video.",
    );
  }
  const limit = UPLOAD_LIMITS[sniffed.kind].maxBytes;
  if (bytes.byteLength > limit) {
    throw new ApiError("PAYLOAD_TOO_LARGE", `This ${sniffed.kind} is larger than ${limit / MB} MB.`);
  }
  return sniffed;
}

export interface Processed {
  body: Uint8Array;
  mime: string;
  ext: "webp" | "pdf" | "mp4" | "webm";
  width: number | null;
  height: number | null;
}

/** Longest edge we keep; larger images are scaled down (never up). */
export const MAX_IMAGE_EDGE = 2560;

/** Images are decoded and re-encoded to WebP: strips EXIF/GPS and any payload hidden in the original. */
async function processImage(bytes: Uint8Array): Promise<Processed> {
  try {
    const { data, info } = await sharp(bytes, { limitInputPixels: 80_000_000 })
      .rotate()
      .resize({ width: MAX_IMAGE_EDGE, height: MAX_IMAGE_EDGE, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { body: data, mime: "image/webp", ext: "webp", width: info.width, height: info.height };
  } catch {
    throw new ApiError("UNSUPPORTED_MEDIA_TYPE", "This image couldn't be read. It may be damaged; try exporting it again.");
  }
}

export async function processUpload(bytes: Uint8Array): Promise<Processed & { kind: MediaKind }> {
  const sniffed = identify(bytes);
  if (sniffed.kind === "image") return { ...(await processImage(bytes)), kind: "image" };
  const ext = sniffed.mime === "application/pdf" ? "pdf" : (sniffed.mime.split("/")[1] as "mp4" | "webm");
  return { body: bytes, mime: sniffed.mime, ext, width: null, height: null, kind: sniffed.kind };
}
