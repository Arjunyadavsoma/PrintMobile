import test from 'node:test';
import assert from 'node:assert/strict';
import {getEnv, isApiConfigured, isValidHttpUrl, setRuntimeApiBaseUrl} from '../../src/config/env';

test('environment defaults', () => {
  setRuntimeApiBaseUrl(null);
  const env = getEnv();
  assert.equal(env.apiBaseUrl, '');
  assert.equal(env.deepLinkScheme, 'printelyx');
  assert.equal(env.requestTimeoutMs, 15000);
  assert.equal(isApiConfigured(), false);
});

test('setRuntimeApiBaseUrl accepts valid https URLs and trims trailing slashes', () => {
  assert.equal(setRuntimeApiBaseUrl('https://api.printelyx.example/'), true);
  assert.equal(isApiConfigured(), true);
  assert.equal(getEnv().apiBaseUrl, 'https://api.printelyx.example');
});

test('setRuntimeApiBaseUrl rejects malformed and non-http URLs', () => {
  assert.equal(setRuntimeApiBaseUrl('not a url'), false);
  assert.equal(setRuntimeApiBaseUrl('ftp://api.example.com'), false);
  assert.equal(setRuntimeApiBaseUrl(''), false);
  // a rejected value must not clobber the previously accepted one
  assert.equal(getEnv().apiBaseUrl, 'https://api.printelyx.example');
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
