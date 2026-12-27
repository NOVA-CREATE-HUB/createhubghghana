import { errorResponseSchema, type ErrorCode } from "@create/contract";

/**
 * Every failed API call becomes an ApiClientError. `fields` maps dot paths
 * ("hero.heading") to one plain-language message, as the API sends them.
 */
export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ErrorCode | "NETWORK";
  readonly fields: Record<string, string>;
  readonly details: Record<string, unknown>;

  constructor(
    status: number,
    code: ErrorCode | "NETWORK",
    message: string,
    fields: Record<string, string> = {},
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.details = details;
  }

  get isConflict() {
    return this.code === "CONFLICT";
  }
  get isValidation() {
    return this.code === "VALIDATION";
  }
  get isForbidden() {
    return this.code === "FORBIDDEN";
  }
  get isNetwork() {
    return this.code === "NETWORK";
  }
}

const FALLBACK_MESSAGES: Record<number, string> = {
  401: "Your session has ended. Sign in again to continue.",
  403: "Your role doesn't allow this.",
  404: "That item was not found. It may have been deleted.",
  409: "Someone else changed this at the same time.",
  413: "That file is too large.",
  429: "Too many attempts. Wait a minute and try again.",
};

/** Turns a non-2xx Response into an ApiClientError, reading the contract's error shape. */
export async function toApiError(response: Response): Promise<ApiClientError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  const parsed = errorResponseSchema.safeParse(body);
  if (parsed.success) {
    const { code, message, fields, details } = parsed.data.error;
    return new ApiClientError(response.status, code, message, fields ?? {}, details ?? {});
  }
  const message =
    FALLBACK_MESSAGES[response.status] ?? "Something went wrong on our side. Please try again.";
  return new ApiClientError(response.status, response.status >= 500 ? "INTERNAL" : "BAD_REQUEST", message);
}

export function networkError(): ApiClientError {
  return new ApiClientError(
    0,
    "NETWORK",
    "We couldn't reach the server. Check your connection and try again.",
  );
}

/** A friendly message for any thrown value. */
export function messageOf(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}
