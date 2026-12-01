/**
 * API client: the single gateway between the app and the Printelyx SaaS.
 *
 * Responsibilities:
 *  - resolve the base URL from the runtime environment (never hardcoded),
 *  - attach the bearer token and idempotency keys,
 *  - encode query strings,
 *  - delegate transport concerns (timeout, retry, parsing) to `Http`.
 *
 * Contract v1 (see docs/android/API_INTEGRATION_MATRIX.md):
 *  - `GET` requests are retried once after transient failures; all other
 *    methods are never retried unless the caller supplies an idempotency key,
 *    in which case the backend is trusted to deduplicate.
 */

import {getEnv} from '../../config/env';
import {AppError} from '../../core/errors';
import {Http, HttpMethod, HttpResponseLike, FetchLike, RetryPolicy} from '../../core/http';

export type TokenGetter = () => Promise<string | null>;

export interface ApiRequest {
  method: HttpMethod;
  /** Endpoint path starting with `/` (full SaaS path, e.g. `/api/v1/shops`). */
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  /**
   * Per-order guest credential (the SaaS order token). When set, the client
   * sends `X-Order-Token` — verified against source in Phase 14.1
   * (`withOrderAccess` in the SaaS). The SaaS has no Idempotency-Key
   * mechanism; idempotency comes from order tokens, chunk checksums and the
   * place-order orderId semantics — nothing is invented client-side.
   */
  orderToken?: string;
  timeoutMs?: number;
  retry?: RetryPolicy;
}

export interface ApiClientDeps {
  fetchFn?: FetchLike;
  fetchResponse?: HttpResponseLike;
}

function defaultRetryFor(method: HttpMethod): RetryPolicy {
  return method === 'GET' ? 'once' : 'never';
}

/** Correlation id per request — the SaaS echoes it as `x-request-id`. */
function newRequestId(): string {
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildUrl(
  base: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): string {
  const normalizedBase = base.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  let url = `${normalizedBase}${normalizedPath}`;
  if (query) {
    const pairs = Object.entries(query)
      .filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    if (pairs.length > 0) {
      url = `${url}?${pairs.join('&')}`;
    }
  }
  return url;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly http: Http;
  private tokenGetter?: TokenGetter;

  constructor(baseUrl: string, http: Http = new Http()) {
    if (baseUrl.trim() === '') {
      throw new AppError(
        'not_configured',
        'The Printelyx API endpoint is not configured. Set the server address in Settings.',
      );
    }
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.http = http;
  }

  /** Bind a token source (the session store, once wired in Phase 3). */
  setTokenGetter(getter: TokenGetter): void {
    this.tokenGetter = getter;
  }

  /** Base URL for out-of-band requests (file uploads). */
  getBaseUrl(): string {
    return this.baseUrl;
  }

  /** Authorization headers for out-of-band requests (file uploads). */
  async getAuthHeaders(): Promise<Record<string, string>> {
    const token = this.tokenGetter ? await this.tokenGetter() : null;
    return token ? {Authorization: `Bearer ${token}`} : {};
  }

  async request<T>(req: ApiRequest): Promise<T> {
    const env = getEnv();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Request-Id': newRequestId(),
    };
    if (req.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.tokenGetter ? await this.tokenGetter() : null;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (req.orderToken) {
      headers['X-Order-Token'] = req.orderToken;
    }
    return this.http.request<T>({
      method: req.method,
      url: buildUrl(this.baseUrl, req.path, req.query),
      headers,
      body: req.body === undefined ? undefined : JSON.stringify(req.body),
      timeoutMs: req.timeoutMs ?? env.requestTimeoutMs,
      retry: req.retry ?? defaultRetryFor(req.method),
      retryBackoffMs: env.retryBackoffMs,
    });
  }

  get<T>(path: string, query?: ApiRequest['query']): Promise<T> {
    return this.request<T>({method: 'GET', path, query});
  }

  post<T>(path: string, body?: unknown, options?: {orderToken?: string}): Promise<T> {
    return this.request<T>({method: 'POST', path, body, orderToken: options?.orderToken});
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>({method: 'PATCH', path, body});
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>({method: 'DELETE', path});
  }
}
