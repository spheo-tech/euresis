export type ErrorKind =
  | "validation"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "quota_exhausted"
  | "upstream"
  | "timeout"
  | "internal";

const STATUS: Record<ErrorKind, number> = {
  validation: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  quota_exhausted: 503,
  upstream: 502,
  timeout: 504,
  internal: 500,
};

const RETRYABLE: ReadonlySet<ErrorKind> = new Set<ErrorKind>([
  "rate_limited",
  "quota_exhausted",
  "upstream",
  "timeout",
]);

export class AppError extends Error {
  readonly kind: ErrorKind;
  readonly status: number;
  readonly retryable: boolean;
  readonly details?: unknown;

  constructor(kind: ErrorKind, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.kind = kind;
    this.status = STATUS[kind];
    this.retryable = RETRYABLE.has(kind);
    this.details = details;
  }
}

export const validationError = (message: string, details?: unknown) =>
  new AppError("validation", message, details);
export const unauthorized = (message = "Not authenticated") =>
  new AppError("unauthorized", message);
export const forbidden = (message = "Not allowed") => new AppError("forbidden", message);
export const notFound = (message = "Not found") => new AppError("not_found", message);
export const conflict = (message: string) => new AppError("conflict", message);
export const rateLimited = (message = "Too many requests") =>
  new AppError("rate_limited", message);
export const quotaExhausted = (message: string) => new AppError("quota_exhausted", message);
export const upstreamError = (message: string, details?: unknown) =>
  new AppError("upstream", message, details);
export const timeoutError = (message: string) => new AppError("timeout", message);
export const internalError = (message: string, details?: unknown) =>
  new AppError("internal", message, details);

export function isRetryable(error: unknown): boolean {
  return error instanceof AppError && error.retryable;
}

export function toPublicError(error: unknown): { error: string; kind: ErrorKind; status: number } {
  if (error instanceof AppError) {
    return { error: error.message, kind: error.kind, status: error.status };
  }
  return { error: "Something went wrong", kind: "internal", status: 500 };
}
