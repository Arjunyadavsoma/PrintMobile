/**
 * Phase 15.4 — authentication and session reliability, against the LIVE SaaS.
 *
 * Verifies the real DB-backed behavior the app depends on: rotating
 * single-use refresh tokens, replay rejection, exactly-one-winner concurrent
 * refresh, invalid-token handling, and logout invalidation. Never mocked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVE, LIVE_BASE, SEED, liveClient, loginClient} from './liveHarness';
import {authApi} from '../../src/services/api/saas/authApi';
import {AppError} from '../../src/core/errors';

/** Route warm-up: next dev compiles each route on first hit, which can
 * exceed the 15 s app timeout — touch the auth routes with a plain fetch
 * (no timeout) before the app-layer assertions run. */
test('live warm-up: auth routes respond', {skip: !LIVE}, async () => {
  for (const [method, path] of [
    ['POST', '/api/v1/auth/login'],
    ['POST', '/api/v1/auth/refresh'],
    ['POST', '/api/v1/auth/logout'],
    ['GET', '/api/v1/me'],
  ] as const) {
    const res = await fetch(`${LIVE_BASE}${path}`, {
      method,
      headers: {'Content-Type': 'application/json'},
      body: method === 'GET' ? undefined : '{}',
    });
    assert.ok(res.status >= 400 || res.status === 200, `${path} responded`);
  }
});

test('live: owner login returns a real session with the owner role', {skip: !LIVE}, async () => {
  const client = liveClient();
  const session = await authApi.login(client, {email: SEED.ownerEmail, password: SEED.password});
  assert.equal(session.user.role, 'owner');
  assert.ok(session.user.shopId, 'owner session carries the shopId');
  assert.ok(session.accessToken.split('.').length === 3, 'access token is a JWT');
  assert.ok(session.refreshToken.length >= 32, 'refresh token is an opaque secret');
});

test('live: wrong password is rejected and never returns tokens', {skip: !LIVE}, async () => {
  const client = liveClient();
  await assert.rejects(
    authApi.login(client, {email: SEED.ownerEmail, password: 'WrongPassword1'}),
    (err: unknown) => {
      const appErr = err as AppError;
      assert.equal(appErr.kind, 'unauthorized');
      return true;
    },
  );
});

test('live: refresh rotates single-use tokens; replaying the old one is rejected', {skip: !LIVE}, async () => {
  const client = liveClient();
  const session = await authApi.login(client, {email: SEED.ownerEmail, password: SEED.password});
  const first = await authApi.refresh(client, session.refreshToken);
  assert.ok(first.accessToken.length > 0);
  assert.notEqual(first.refreshToken, session.refreshToken, 'rotation issues a new refresh token');
  // The old token was consumed — replaying it must fail (DB-backed rotation).
  await assert.rejects(
    authApi.refresh(client, session.refreshToken),
    (err: unknown) => {
      assert.equal((err as AppError).kind, 'unauthorized');
      return true;
    },
  );
});

test('live: concurrent refresh with one token — exactly one winner, no double rotation', {skip: !LIVE}, async () => {
  const client = liveClient();
  const session = await authApi.login(client, {email: SEED.ownerEmail, password: SEED.password});
  const attempts = await Promise.allSettled(
    Array.from({length: 5}, () => authApi.refresh(client, session.refreshToken)),
  );
  const winners = attempts.filter(a => a.status === 'fulfilled');
  const losers = attempts.filter(a => a.status === 'rejected');
  assert.equal(winners.length, 1, `exactly one refresh wins the rotation race (got ${winners.length})`);
  assert.equal(losers.length, 4);
  for (const loser of losers) {
    const reason = (loser as PromiseRejectedResult).reason as AppError;
    assert.equal(reason.kind, 'unauthorized', 'race losers get a clear 401, never a server error');
  }
});

test('live: an invalid refresh token is rejected', {skip: !LIVE}, async () => {
  const client = liveClient();
  await assert.rejects(
    authApi.refresh(client, 'not-a-real-refresh-token'),
    (err: unknown) => {
      assert.equal((err as AppError).kind, 'unauthorized');
      return true;
    },
  );
});

test('live: logout invalidates the refresh token server-side', {skip: !LIVE}, async () => {
  const {client, refreshToken} = await loginClient(SEED.operatorEmail, SEED.password);
  await authApi.logout(client, refreshToken);
  await assert.rejects(
    authApi.refresh(client, refreshToken),
    (err: unknown) => {
      assert.equal((err as AppError).kind, 'unauthorized');
      return true;
    },
  );
});

test('live: /me enforces authentication (no token, no profile)', {skip: !LIVE}, async () => {
  const client = liveClient();
  await assert.rejects(
    authApi.getMe(client),
    (err: unknown) => {
      assert.equal((err as AppError).kind, 'unauthorized');
      return true;
    },
  );
});
