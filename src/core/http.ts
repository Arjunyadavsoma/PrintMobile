/**
 * Generic JSON-over-HTTP transport for the Printelyx SaaS API.
 *
 * The SaaS response envelope (verified against source, Phase 14.1):
 *   success: `{ "success": true, "data": <payload>, "meta"?: {...} }`
 *   failure: `{ "success": false, "error": { "code": string, "message": string, "details"?: unknown } }`
 * Raw-byte responses (file downloads, receipts) bypass this module.
 *
 * Framework-free: injectable fetch for unit tests. Timeouts, single retry of
 * idempotent GETs, and error normalization with the SaaS error codes
 * preserved on the AppError (`code`, e.g. PRICES_CHANGED, UPLOAD_EXPIRED).
 */

import {AppError, errorKindForStatus} from './errors';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

/** Structural subset of the platform `Response` used by this module. */
export interface HttpResponseLike {
  status: number;
  json(): Promise<unknown>;
}

/** Structural subset of the platform `fetch`. */
export type FetchLike = (url: string, init: FetchInitLike) => Promise<HttpResponseLike>;

export interface FetchInitLike {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignalLike;
}

export interface AbortSignalLike {
  readonly aborted: boolean;
  addEventListener(type: 'abort', listener: () => void): void;
  removeEventListener(type: 'abort', listener: () => void): void;
}

export interface AbortControllerLike {
  readonly signal: AbortSignalLike;
  abort(): void;
}

/** `'once'` retries a request a single time after a transient failure. */
export type RetryPolicy = 'never' | 'once';

export interface HttpRequest {
  method: HttpMethod;
  url: string;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs: number;
  retry: RetryPolicy;
  retryBackoffMs: number;
}

export interface HttpOptions {
  fetchFn: FetchLike;
  abortControllerFactory: () => AbortControllerLike;
}

/** The SaaS success/failure envelope. */
interface SaasEnvelope {
  success?: boolean;
  data?: unknown;
  meta?: unknown;
  error?: {code?: unknown; message?: unknown; details?: unknown};
}

function defaultAbortControllerFactory(): AbortControllerLike {
  const Controller = (globalThis as {AbortController?: new () => AbortControllerLike}).AbortController;
  if (!Controller) {
    throw new AppError('not_configured', 'AbortController is unavailable on this platform');
  }
  return new Controller();
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

function extractApiError(status: number, body: unknown): AppError {
  const envelope = (body ?? {}) as SaasEnvelope;
  const err = envelope.error ?? {};
  const code = typeof err.code === 'string' ? err.code : undefined;
  const message =
    typeof err.message === 'string' && err.message !== '' ? err.message : `Request failed with status ${status}`;
  return new AppError(errorKindForStatus(status), message, {status, code, details: err.details});
}

export class Http {
  private readonly fetchFn: FetchLike;
  private readonly abortFactory: () => AbortControllerLike;

  constructor(options?: Partial<HttpOptions>) {
    this.fetchFn = options?.fetchFn ?? (globalThis.fetch.bind(globalThis) as unknown as FetchLike);
    this.abortFactory = options?.abortControllerFactory ?? defaultAbortControllerFactory;
  }

  async request<T>(req: HttpRequest): Promise<T> {
    try {
      return await this.attempt<T>(req);
    } catch (e) {
      if (req.retry === 'once' && isTransient(e)) {
        await delay(req.retryBackoffMs);
        return this.attempt<T>(req);
      }
      throw e;
    }
  }

  private async attempt<T>(req: HttpRequest): Promise<T> {
    const controller = this.abortFactory();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, req.timeoutMs);

    try {
      const response = await this.fetchFn(req.url, {
        method: req.method,
        headers: req.headers,
        body: req.body,
        signal: controller.signal,
      });
      if (response.status === 204 || response.status === 205) {
        return undefined as T;
      }
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new AppError('api', `The server returned an invalid response body (${response.status})`, {
          status: response.status,
        });
      }
      const envelope = body as SaasEnvelope | null | undefined;
      if (response.status >= 200 && response.status < 300) {
        if (envelope && envelope.success === true) {
          return envelope.data as T;
        }
        if (envelope && envelope.success === false) {
          // An explicit failure envelope with a 2xx status is the error it declares.
          throw extractApiError(response.status, envelope);
        }
        throw new AppError('api', 'The server response was missing the success envelope.', {status: response.status});
      }
      throw extractApiError(response.status, envelope);
    } catch (e) {
      if (timedOut || controller.signal.aborted) {
        throw new AppError('timeout', 'The request timed out. Please try again.', {cause: e});
      }
      if (e instanceof AppError) {
        throw e;
      }
      throw new AppError('network', 'A network error occurred. Please check your connection.', {cause: e});
    } finally {
      clearTimeout(timer);
    }
  }
}

function isTransient(e: unknown): boolean {
  if (!(e instanceof AppError)) {
    return false;
  }
  return e.kind === 'network' || e.kind === 'timeout' || e.kind === 'server' || e.kind === 'rate_limited';
}
