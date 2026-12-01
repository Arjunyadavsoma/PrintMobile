import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../src/core/errors';
import {createLogger} from '../../src/core/logger';
import {InMemoryTokenStorage} from '../../src/core/tokenStorage';
import {createSessionStore, decodeJwtExp} from '../../src/stores/session';
import {ApiHarness} from '../support/apiHarness';

/** A fake JWT with a controllable exp. */
function fakeJwt(expiresInSeconds: number): string {
  const header = Buffer.from(JSON.stringify({alg: 'HS256', typ: 'JWT'})).toString('base64url');
  const payload = Buffer.from(JSON.stringify({exp: Math.floor(Date.now() / 1000) + expiresInSeconds})).toString('base64url');
  return `${header}.${payload}.sig`;
}

const SESSION_BODY = {
  accessToken: fakeJwt(900),
  refreshToken: 'refresh-token-1',
  expiresIn: 900,
  user: {id: 'u1', email: 'owner@shop.com', role: 'owner', shopId: 'shop-1'},
};

function makeStore() {
  const harness = new ApiHarness();
  const storage = new InMemoryTokenStorage();
  const store = createSessionStore({api: harness.client, storage, logger: createLogger()});
  return {store, storage, harness};
}

test('restore with no stored token ends unauthenticated', async () => {
  const {store} = makeStore();
  await store.getState().restore();
  assert.equal(store.getState().status, 'unauthenticated');
});

test('restore refreshes the stored token and verifies the role via /me', async () => {
  const {store, storage, harness} = makeStore();
  await storage.setAccessToken('refresh-token-1');
  harness.respondWith(200, {accessToken: fakeJwt(900), refreshToken: 'refresh-token-2'});
  harness.respondWith(200, {id: 'u1', email: 'owner@shop.com', phone: '9999999999', role: 'owner', shopId: 'shop-1'});
  await store.getState().restore();
  assert.equal(store.getState().status, 'authenticated');
  assert.equal(store.getState().user?.role, 'owner');
  assert.equal(store.getState().verified, true);
  assert.equal(harness.calls[0]?.url, 'https://api.printelyx.example/api/v1/auth/refresh');
  assert.equal(harness.calls[1]?.url, 'https://api.printelyx.example/api/v1/me');
  assert.equal(await storage.getAccessToken(), 'refresh-token-2', 'rotated refresh token is persisted');
});

test('restore with a rejected refresh clears the token and signs out', async () => {
  const {store, storage, harness} = makeStore();
  await storage.setAccessToken('refresh-token-replayed');
  harness.respondWith(401, {error: {code: 'UNAUTHORIZED', message: 'Refresh token is invalid, expired, or already used'}});
  await store.getState().restore();
  assert.equal(store.getState().status, 'unauthenticated');
  assert.equal(await storage.getAccessToken(), null);
});

test('restore with a transient failure keeps the stored token but never claims a session', async () => {
  const {store, storage, harness} = makeStore();
  await storage.setAccessToken('refresh-token-1');
  harness.respondWith(500, {error: {code: 'INTERNAL_ERROR', message: 'Internal server error'}});
  await store.getState().restore();
  assert.equal(store.getState().status, 'unauthenticated');
  assert.equal(await storage.getAccessToken(), 'refresh-token-1', 'offline users keep their session for the next launch');
});

test('signIn authenticates and persists the rotating refresh token', async () => {
  const {store, storage, harness} = makeStore();
  harness.respondWith(200, SESSION_BODY);
  await store.getState().signIn('owner@shop.com', 'correct1');
  assert.equal(store.getState().status, 'authenticated');
  assert.equal(store.getState().user?.role, 'owner');
  assert.equal(harness.calls[0]?.url, 'https://api.printelyx.example/api/v1/auth/login');
  assert.deepEqual(JSON.parse(harness.calls[0]?.init.body ?? '{}'), {
    email: 'owner@shop.com',
    password: 'correct1',
  });
  assert.equal(await storage.getAccessToken(), 'refresh-token-1');
});

test('signIn surfaces invalid credentials and never stores tokens', async () => {
  const {store, storage, harness} = makeStore();
  harness.respondWith(401, {error: {code: 'UNAUTHORIZED', message: 'Invalid email or password'}});
  await assert.rejects(store.getState().signIn('owner@shop.com', 'wrong1'), (e: unknown) => {
    assert.ok(e instanceof AppError);
    assert.equal(e.kind, 'unauthorized');
    return true;
  });
  assert.equal(store.getState().status, 'unauthenticated');
  assert.equal(await storage.getAccessToken(), null);
});

test('signOut clears local state even when the server call fails', async () => {
  const {store, storage, harness} = makeStore();
  harness.respondWith(200, SESSION_BODY);
  await store.getState().signIn('owner@shop.com', 'correct1');
  harness.respondWith(500, {error: {code: 'INTERNAL_ERROR', message: 'Internal server error'}});
  await store.getState().signOut();
  assert.equal(store.getState().status, 'unauthenticated');
  assert.equal(store.getState().user, null);
  assert.equal(await storage.getAccessToken(), null);
});

test('getAccessToken returns a valid token without a round trip', async () => {
  const {store, harness} = makeStore();
  harness.respondWith(200, SESSION_BODY);
  await store.getState().signIn('owner@shop.com', 'correct1');
  const callsBefore = harness.calls.length;
  const token = await store.getState().getAccessToken();
  assert.ok(token);
  assert.equal(harness.calls.length, callsBefore, 'no extra request for a fresh token');
});

test('getAccessToken auto-refreshes an expired access token', async () => {
  const {store, harness} = makeStore();
  harness.respondWith(200, {
    ...SESSION_BODY,
    accessToken: fakeJwt(-60), // already expired
  });
  await store.getState().signIn('owner@shop.com', 'correct1');
  harness.respondWith(200, {accessToken: fakeJwt(900), refreshToken: 'refresh-token-2'});
  const token = await store.getState().getAccessToken();
  assert.ok(token);
  assert.equal(harness.calls[harness.calls.length - 1]?.url, 'https://api.printelyx.example/api/v1/auth/refresh');
});

test('getAccessToken is null when signed out', async () => {
  const {store} = makeStore();
  assert.equal(await store.getState().getAccessToken(), null);
});

test('decodeJwtExp reads expiry and rejects garbage', () => {
  assert.equal(typeof decodeJwtExp(fakeJwt(60)), 'number');
  assert.equal(decodeJwtExp('not-a-jwt'), null);
  assert.equal(decodeJwtExp('a.b'), null);
  assert.equal(decodeJwtExp(`${Buffer.from('{}').toString('base64url')}.x.y`), null);
});
