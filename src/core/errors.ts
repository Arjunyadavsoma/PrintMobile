/**
 * Single error type for the whole application, discriminated by `kind`.
 * The API layer and pure logic throw AppError exclusively; UI maps `kind`
 * to user-facing messages and retry affordances.
 */

export type ErrorKind =
  | 'not_configured'
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'validation'
  | 'conflict'
  | 'rate_limited'
  | 'server'
  | 'api'
  | 'unknown';

export interface AppErrorInit {
  status?: number;
  /** Backend error code, e.g. `INVALID_CREDENTIALS`. */
  code?: string;
  /** Structured backend details (field-level validation issues). */
  details?: unknown;
  cause?: unknown;
}

export class AppError extends Error {
  readonly kind: ErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;

  constructor(kind: ErrorKind, message: string, init: AppErrorInit = {}) {
    super(message);
    this.name = 'AppError';
    this.kind = kind;
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    if (init.cause !== undefined && 'cause' in Error.prototype) {
      (this as {cause?: unknown}).cause = init.cause;
    }
  }
}

export function isAppError(e: unknown): e is AppError {
  return e instanceof AppError;
}

/** Kinds where re-issuing the same request can plausibly succeed. */
export function isRetryableErrorKind(kind: ErrorKind): boolean {
  return kind === 'network' || kind === 'timeout' || kind === 'rate_limited' || kind === 'server';
}

/** Map an unknown thrown value to an AppError without losing information. */
export function toAppError(e: unknown): AppError {
  if (isAppError(e)) {
    return e;
  }
  if (e instanceof Error) {
    return new AppError('unknown', e.message, {cause: e});
  }
  return new AppError('unknown', 'An unexpected error occurred');
}

/** Map an HTTP status code to the coarse error kind used by the UI. */
export function errorKindForStatus(status: number): ErrorKind {
  if (status === 400 || status === 422) {
    return 'validation';
  }
  if (status === 401) {
    return 'unauthorized';
  }
  if (status === 403) {
    return 'forbidden';
  }
  if (status === 404) {
    return 'not_found';
  }
  if (status === 409) {
    return 'conflict';
  }
  if (status === 429) {
    return 'rate_limited';
  }
  if (status >= 500) {
    return 'server';
  }
  return 'api';
}
