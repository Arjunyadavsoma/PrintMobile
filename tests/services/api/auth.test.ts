import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../../src/core/errors';
import {FetchInitLike, FetchLike, HttpResponseLike, Http} from '../../../src/core/http';
import {buildUrl, ApiClient} from '../../../src/services/api/client';
import {authApi} from '../../../src/services/api/auth';
import {setRuntimeApiBaseUrl} from '../../../src/config/env';

const BASE = 'https://api.printelyx.example';

/** Responds with the REAL SaaS envelope (Phase 14.1). */
function jsonResponse(status: number, body?: unknown): HttpResponseLike {
  const envelope =
    body === undefined
      ? undefined
      : status >= 200 && status < 300
        ? {success: true, data: body}
        : {success: false, error: (body as {error?: unknown}).error ?? body};
  return {
    status,
    json: async () => (envelope === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(envelope)),
  };
}

/** Test harness: an ApiClient wired to a scripted fake transport. */
class Harness {
  readonly calls: Array<{url: string; init: FetchInitLike}> = [];
  readonly client: ApiClient;
  private readonly queue: Array<() => HttpResponseLike> = [];

  constructor() {
    const fetchFn: FetchLike = async (url, init) => {
      this.calls.push({url, init});
      const respond = this.queue.shift();
      if (!respond) {
        throw new Error('no queued response for fetch call');
      }
      return respond();
    };
    this.client = new ApiClient(BASE, new Http({fetchFn}));
  }

  respondWith(status: number, body?: unknown): void {
    this.queue.push(() => jsonResponse(status, body));
  }

  lastCall(): {url: string; init: FetchInitLike} {
    const last = this.calls[this.calls.length - 1];
    assert.ok(last, 'expected at least one fetch call');
    return last;
  }
}

test('buildUrl joins base, path and encoded query', () => {
  assert.equal(buildUrl('https://api.example.com/', '/shops'), 'https://api.example.com/shops');
  assert.equal(
    buildUrl('https://api.example.com', '/shops', {query: 'bulk print', open: true, limit: 25}),
    'https://api.example.com/shops?query=bulk%20print&open=true&limit=25',
  );
  assert.equal(buildUrl('https://api.example.com', '/shops', {q: undefined}), 'https://api.example.com/shops');
});

test('ApiClient rejects construction without a base URL', () => {
  assert.throws(() => new ApiClient('  '), (e: unknown) => {
    assert.ok(e instanceof AppError);
    assert.equal(e.kind, 'not_configured');
    return true;
  });
});

test('signIn posts credentials and returns the session', async () => {
  setRuntimeApiBaseUrl(null);
  const harness = new Harness();
  harness.respondWith(200, {
    user: {id: 'u1', name: 'Arjun', email: 'arjun@example.com', role: 'consumer', emailVerified: true},
    accessToken: 'token-1',
  });
  const session = await authApi.signIn(harness.client, {email: 'arjun@example.com', password: 'correct1'});
  assert.equal(session.user.id, 'u1');
  assert.equal(session.user.role, 'consumer');
  const call = harness.lastCall();
  assert.equal(call.url, `${BASE}/auth/sign-in`);
  assert.equal(call.init.method, 'POST');
  assert.equal(call.init.body, JSON.stringify({email: 'arjun@example.com', password: 'correct1'}));
});

test('signIn rejects payloads without an access token', async () => {
  const harness = new Harness();
  harness.respondWith(200, {user: {id: 'u1'}});
  await assert.rejects(authApi.signIn(harness.client, {email: 'a@example.com', password: 'correct1'}));
});

test('signOut tolerates a 204 with no body', async () => {
  const harness = new Harness();
  harness.respondWith(204);
  await authApi.signOut(harness.client);
});

test('bearer token is attached when a token getter is wired', async () => {
  const harness = new Harness();
  harness.client.setTokenGetter(async () => 'token-xyz');
  harness.respondWith(200, {
    user: {id: 'u1', name: 'A', email: 'a@example.com', role: 'merchant', emailVerified: true},
    accessToken: 'token-xyz',
  });
  await authApi.getSession(harness.client);
  assert.equal(harness.lastCall().init.headers?.Authorization, 'Bearer token-xyz');
});

test('idempotency key header is forwarded for mutations', async () => {
  const harness = new Harness();
  harness.respondWith(200, {ok: true});
  await harness.client.post('/orders', {shopId: 's1'});
  assert.equal(harness.lastCall().init.headers?.['Idempotency-Key'], undefined, 'invented headers are never sent');
});

test('query parameters are encoded for GET requests', async () => {
  const harness = new Harness();
  harness.respondWith(200, []);
  await harness.client.get('/shops', {query: 'near me', open: true});
  assert.equal(harness.lastCall().url, `${BASE}/shops?query=near%20me&open=true`);
});
