/**
 * Runtime environment configuration.
 *
 * This module is intentionally framework-free (no react-native imports) so it
 * compiles and unit-tests under Node without an Android toolchain.
 *
 * The API base URL has NO default. The Printelyx SaaS endpoint must be
 * provided explicitly (runtime override via `setRuntimeApiBaseUrl`, wired to
 * a debug setting in-app). An unconfigured client fails loudly with a
 * `not_configured` error instead of calling a guessed hostname.
 */

export interface AppEnvConfig {
  /** Base URL of the Printelyx SaaS API, e.g. `https://api.example.com`. Empty when unconfigured. */
  apiBaseUrl: string;
  /** URL scheme used for deep links (`printelyx://...`). */
  deepLinkScheme: string;
  /** Default per-request timeout in milliseconds. */
  requestTimeoutMs: number;
  /** Retry backoff for idempotent GET requests that fail transiently. */
  retryBackoffMs: number;
}

const DEEP_LINK_SCHEME = 'printelyx';
const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_RETRY_BACKOFF_MS = 500;

let runtimeApiBaseUrl: string | null = null;

/**
 * Documented environment presets (Phase 14.2). The emulator alias is the
 * correct way to reach a dev server on the host machine — `localhost`
 * inside the emulator refers to the emulator itself.
 */
export const ENVIRONMENT_PRESETS = {
  /** Next.js dev server on the same machine running the emulator. */
  emulator: 'http://10.0.2.2:3000',
  /** Physical device on the same LAN (adjust the host IP). */
  device: 'http://192.168.1.10:3000',
  /** Production must be HTTPS. */
  production: 'https://printelyx.cc.cd',
} as const;

/** Production rule: release builds must talk to an HTTPS origin. */
export function isProductionSafeUrl(url: string): boolean {
  return url.startsWith('https://');
}

export function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Set or clear the API base URL at runtime. Returns true when accepted.
 * Only absolute http(s) URLs are accepted; a trailing slash is tolerated.
 * Passing `null` clears the override; an empty string is rejected as invalid
 * input rather than silently clearing the endpoint.
 */
export function setRuntimeApiBaseUrl(url: string | null): boolean {
  if (url === null) {
    runtimeApiBaseUrl = null;
    return true;
  }
  if (url.trim() === '') {
    return false;
  }
  const trimmed = url.trim();
  if (!isValidHttpUrl(trimmed)) {
    return false;
  }
  runtimeApiBaseUrl = trimmed.replace(/\/+$/, '');
  return true;
}

export function getEnv(): AppEnvConfig {
  return {
    apiBaseUrl: runtimeApiBaseUrl ?? '',
    deepLinkScheme: DEEP_LINK_SCHEME,
    requestTimeoutMs: DEFAULT_TIMEOUT_MS,
    retryBackoffMs: DEFAULT_RETRY_BACKOFF_MS,
  };
}

export function isApiConfigured(): boolean {
  return runtimeApiBaseUrl !== null && runtimeApiBaseUrl !== '';
}
