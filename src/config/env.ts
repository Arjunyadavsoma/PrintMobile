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
 * Build channel enforcement (Phase 15.1). The default is the FAIL-SAFE
 * 'production': release builds must never talk cleartext HTTP or reach
 * loopback/private LAN hosts (a restored or mistyped setting must not
 * redirect authenticated traffic). `bootstrapApp()` sets the real mode from
 * `__DEV__`; tests that need the flexible dev rules opt in explicitly.
 */
export type EnvironmentMode = 'development' | 'production';

let environmentMode: EnvironmentMode = 'production';

export function setEnvironmentMode(mode: EnvironmentMode): void {
  environmentMode = mode;
}

export function getEnvironmentMode(): EnvironmentMode {
  return environmentMode;
}

/** Hosts that can never be a legitimate production Printelyx server. */
const PRIVATE_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^\[?::1\]?$/i,
];

export function isPrivateHost(hostname: string): boolean {
  return PRIVATE_HOST_PATTERNS.some(p => p.test(hostname));
}

/**
 * Phase 15.1 (directive delta): release builds may only talk to explicitly
 * approved production hosts. Any public HTTPS host that is NOT on this list —
 * including staging hostnames and look-alike domains — is rejected with
 * 'host-not-allowed'. When the production domain changes, update this list
 * (the ONLY place hostnames are approved) and add a test.
 */
export const PRODUCTION_API_HOST_ALLOWLIST: readonly string[] = ['printelyx.cc.cd'];

/**
 * Why a URL is rejected for production use, or null when it is safe:
 * 'not-https' (cleartext), 'private-host' (loopback/LAN host),
 * 'host-not-allowed' (not on the allowlist), 'invalid'.
 */
export function productionUrlRejectionReason(
  url: string,
): 'not-https' | 'private-host' | 'host-not-allowed' | 'invalid' | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return 'invalid';
  }
  if (parsed.protocol !== 'https:') {
    return 'not-https';
  }
  if (isPrivateHost(parsed.hostname)) {
    return 'private-host';
  }
  if (!PRODUCTION_API_HOST_ALLOWLIST.includes(parsed.hostname)) {
    return 'host-not-allowed';
  }
  return null;
}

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

/**
 * Production rule: HTTPS origin on a non-private host. Used by tests and by
 * callers that want to validate a URL before offering it in the UI.
 */
export function isProductionSafeUrl(url: string): boolean {
  return productionUrlRejectionReason(url) === null;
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
 *
 * In 'production' mode (the default, matching release builds) the URL must
 * additionally pass `productionUrlRejectionReason` — HTTPS and a public
 * host — so release builds cannot silently use localhost, LAN addresses
 * or cleartext HTTP.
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
  if (environmentMode === 'production' && productionUrlRejectionReason(trimmed) !== null) {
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
