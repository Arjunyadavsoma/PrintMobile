import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENVIRONMENT_PRESETS,
  getEnvironmentMode,
  getEnv,
  isApiConfigured,
  isProductionSafeUrl,
  isValidHttpUrl,
  productionUrlRejectionReason,
  setEnvironmentMode,
  setRuntimeApiBaseUrl,
} from '../../src/config/env';

test('environment defaults', () => {
  setRuntimeApiBaseUrl(null);
  const env = getEnv();
  assert.equal(env.apiBaseUrl, '');
  assert.equal(env.deepLinkScheme, 'printelyx');
  assert.equal(env.requestTimeoutMs, 15000);
  assert.equal(isApiConfigured(), false);
});

test('setRuntimeApiBaseUrl accepts the allowlisted https URL and trims trailing slashes', () => {
  assert.equal(setRuntimeApiBaseUrl('https://printelyx.cc.cd/'), true);
  assert.equal(isApiConfigured(), true);
  assert.equal(getEnv().apiBaseUrl, 'https://printelyx.cc.cd');
});

test('setRuntimeApiBaseUrl rejects malformed and non-http URLs', () => {
  assert.equal(setRuntimeApiBaseUrl('not a url'), false);
  assert.equal(setRuntimeApiBaseUrl('ftp://api.example.com'), false);
  assert.equal(setRuntimeApiBaseUrl(''), false);
  // a rejected value must not clobber the previously accepted one
  assert.equal(getEnv().apiBaseUrl, 'https://printelyx.cc.cd');
});

test('setRuntimeApiBaseUrl(null) clears the override', () => {
  setRuntimeApiBaseUrl(null);
  assert.equal(isApiConfigured(), false);
  assert.equal(getEnv().apiBaseUrl, '');
});

test('isValidHttpUrl', () => {
  assert.equal(isValidHttpUrl('http://localhost:3000'), true);
  assert.equal(isValidHttpUrl('https://api.example.com/v1'), true);
  assert.equal(isValidHttpUrl('api.example.com'), false);
});

// ---------------------------------------------------------------------------
// Phase 15.1: build-channel environment enforcement.
// The default mode is the FAIL-SAFE 'production' — release builds must never
// silently talk cleartext HTTP or reach loopback/private LAN hosts, and may
// only talk to explicitly allowlisted production hosts.
// ---------------------------------------------------------------------------

test('environment mode defaults to production (fail-safe)', () => {
  assert.equal(getEnvironmentMode(), 'production');
});

test('production mode rejects cleartext, private-host and UNAPPROVED URLs', () => {
  setEnvironmentMode('production');
  setRuntimeApiBaseUrl(null);
  // The allowlisted production host: accepted (trailing slash tolerated).
  assert.equal(setRuntimeApiBaseUrl('https://printelyx.cc.cd/'), true);
  // Cleartext HTTP anywhere: rejected.
  assert.equal(setRuntimeApiBaseUrl('http://printelyx.cc.cd'), false);
  assert.equal(setRuntimeApiBaseUrl('http://api.example.com'), false);
  // Loopback / LAN hosts — even over HTTPS — can never be production.
  assert.equal(setRuntimeApiBaseUrl('https://localhost:3000'), false);
  assert.equal(setRuntimeApiBaseUrl('http://localhost:3000'), false);
  assert.equal(setRuntimeApiBaseUrl('https://127.0.0.1:3000'), false);
  assert.equal(setRuntimeApiBaseUrl('http://10.0.2.2:3000'), false);
  assert.equal(setRuntimeApiBaseUrl('http://192.168.1.10:3000'), false);
  assert.equal(setRuntimeApiBaseUrl('https://172.16.0.1'), false);
  assert.equal(setRuntimeApiBaseUrl('https://172.31.255.255'), false);
  assert.equal(setRuntimeApiBaseUrl('http://169.254.1.1'), false);
  assert.equal(setRuntimeApiBaseUrl('https://[::1]'), false);
  // Public HTTPS but NOT on the allowlist: unapproved hosts — including
  // staging look-alikes and evil suffixes — are rejected.
  assert.equal(setRuntimeApiBaseUrl('https://api.example.com'), false);
  assert.equal(setRuntimeApiBaseUrl('https://staging.printelyx.cc.cd'), false);
  assert.equal(setRuntimeApiBaseUrl('https://printelyx.cc.cd.evil.com'), false);
  // Malformed and empty input: rejected.
  assert.equal(setRuntimeApiBaseUrl('not a url'), false);
  assert.equal(setRuntimeApiBaseUrl('ftp://printelyx.cc.cd'), false);
  assert.equal(setRuntimeApiBaseUrl(''), false);
  assert.equal(setRuntimeApiBaseUrl('   '), false);
  // A rejected value must not clobber the accepted one.
  assert.equal(getEnv().apiBaseUrl, 'https://printelyx.cc.cd');
  setRuntimeApiBaseUrl(null);
});

test('development mode accepts the documented dev presets', () => {
  setEnvironmentMode('development');
  setRuntimeApiBaseUrl(null);
  assert.equal(setRuntimeApiBaseUrl(ENVIRONMENT_PRESETS.emulator), true);
  assert.equal(setRuntimeApiBaseUrl(ENVIRONMENT_PRESETS.device), true);
  // Development is still strict about malformed input.
  assert.equal(setRuntimeApiBaseUrl('not a url'), false);
  // Restore the fail-safe default for any later test.
  setEnvironmentMode('production');
  setRuntimeApiBaseUrl(null);
});

test('productionUrlRejectionReason reports the exact violation', () => {
  assert.equal(productionUrlRejectionReason('http://api.example.com'), 'not-https');
  assert.equal(productionUrlRejectionReason('https://localhost:3000'), 'private-host');
  assert.equal(productionUrlRejectionReason('https://10.0.0.1'), 'private-host');
  assert.equal(productionUrlRejectionReason('not a url'), 'invalid');
  assert.equal(productionUrlRejectionReason('https://printelyx.cc.cd'), null);
  assert.equal(productionUrlRejectionReason('https://api.example.com'), 'host-not-allowed');
  assert.equal(productionUrlRejectionReason('https://staging.printelyx.cc.cd'), 'host-not-allowed');
});

test('production preset is production-safe (allowlisted https host)', () => {
  // A release build must be able to use the documented production endpoint.
  assert.equal(isProductionSafeUrl(ENVIRONMENT_PRESETS.production), true);
  assert.equal(ENVIRONMENT_PRESETS.production.startsWith('https://'), true);
  // None of the dev presets may pass production safety.
  assert.equal(isProductionSafeUrl(ENVIRONMENT_PRESETS.emulator), false);
  assert.equal(isProductionSafeUrl(ENVIRONMENT_PRESETS.device), false);
});

test('production mode persists across setRuntimeApiBaseUrl(null)', () => {
  setEnvironmentMode('production');
  setRuntimeApiBaseUrl(null);
  assert.equal(isApiConfigured(), false);
  assert.equal(getEnvironmentMode(), 'production');
});
