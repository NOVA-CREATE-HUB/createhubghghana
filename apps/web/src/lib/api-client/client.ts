import type { z } from "zod";
import { ApiClientError, networkError, toApiError } from "./errors";

/**
 * Browser-side fetch wrapper for the CMS. Everything goes same-origin to
 * `/api/v1/...` (Next rewrites it to the API), so the httpOnly session cookie
 * rides along and there is no CORS and no token in JavaScript.
 *
 * Responses are parsed with the contract's zod schemas: strict in development
 * and tests (a drift throws, so it is caught before the demo), logged but
 * tolerated in production (the UI keeps working with the raw data).
 */

export const API_BASE = "/api/v1";
const STRICT = process.env.NODE_ENV !== "production";

type Method = "GET" | "POST" | "PATCH" | "DELETE";

export type RequestOptions = {
  /** Don't bounce to the login page on 401 (the login screen itself, session probes). */
  noAuthRedirect?: boolean;
  signal?: AbortSignal;
};

export type Query = Record<string, string | number | boolean | null | undefined>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

/**
 * A full page load, on purpose: after signing in or out every bit of
 * in-memory state (session, caches) must start fresh.
 */
export function hardNavigate(url: string) {
  window.location.assign(url);
}

/** Sends an anonymous visitor to the login screen, remembering where they were. */
export function redirectToLogin() {
  if (typeof window === "undefined") return;
  const { pathname, search } = window.location;
  if (pathname.startsWith("/admin/login")) return;
  hardNavigate(`/admin/login?next=${encodeURIComponent(pathname + search)}`);
}

function parseWith<T>(schema: z.ZodType<T> | undefined, data: unknown, path: string): T {
  if (!schema) return data as T;
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  console.error(`API response for ${path} didn't match the contract`, result.error.issues.slice(0, 5));
  if (STRICT) {
    throw new ApiClientError(500, "INTERNAL", "The server sent data in an unexpected shape. Reload and try again.");
  }
  return data as T;
}

export async function request<T>(
  method: Method,
  path: string,
  options: RequestOptions & { body?: unknown; schema?: z.ZodType<T> } = {},
): Promise<T> {
  const { body, schema, noAuthRedirect, signal } = options;
  let response: Response;
  try {
    response = await fetch(API_BASE + path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? { accept: "application/json" } : { "content-type": "application/json", accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw networkError();
  }
  if (!response.ok) {
    const error = await toApiError(response);
    if (response.status === 401 && !noAuthRedirect) redirectToLogin();
    throw error;
  }
  const data: unknown = await response.json().catch(() => null);
  return parseWith(schema, data, path);
}

export const http = {
  get: <T>(path: string, schema?: z.ZodType<T>, options?: RequestOptions) =>
    request<T>("GET", path, { ...options, schema }),
  post: <T>(path: string, body: unknown, schema?: z.ZodType<T>, options?: RequestOptions) =>
    request<T>("POST", path, { ...options, body: body ?? {}, schema }),
  patch: <T>(path: string, body: unknown, schema?: z.ZodType<T>, options?: RequestOptions) =>
    request<T>("PATCH", path, { ...options, body, schema }),
  delete: <T>(path: string, schema?: z.ZodType<T>, options?: RequestOptions) =>
    request<T>("DELETE", path, { ...options, schema }),
};

export type UploadProgress = (fraction: number) => void;

/** Multipart upload with progress (fetch can't report upload progress, XHR can). */
export function uploadForm<T>(
  path: string,
  form: FormData,
  schema: z.ZodType<T>,
  onProgress?: UploadProgress,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", API_BASE + path);
    xhr.withCredentials = true;
    xhr.setRequestHeader("accept", "application/json");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(event.loaded / event.total);
    };
    xhr.onerror = () => reject(networkError());
    xhr.onload = () => {
      const response = new Response(xhr.responseText || null, {
        status: xhr.status,
        headers: { "content-type": "application/json" },
      });
      if (xhr.status >= 200 && xhr.status < 300) {
        response
          .json()
          .then((data: unknown) => resolve(parseWith(schema, data, path)))
          .catch(reject);
        return;
      }
      if (xhr.status === 401) redirectToLogin();
      toApiError(response).then(reject, reject);
    };
    xhr.send(form);
  });
}

/** Downloads a file response (CSV export) and saves it with the server's filename. */
export async function downloadFile(path: string, fallbackName: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(API_BASE + path, { credentials: "same-origin", cache: "no-store" });
  } catch {
    throw networkError();
  }
  if (!response.ok) {
    if (response.status === 401) redirectToLogin();
    throw await toApiError(response);
  }
  const disposition = response.headers.get("content-disposition") ?? "";
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] ?? fallbackName;
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return filename;
}
