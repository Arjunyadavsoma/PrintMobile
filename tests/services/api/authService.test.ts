import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../../src/core/errors';
import {createAuthService} from '../../../src/services/api/authService';
import {ApiHarness} from '../../support/apiHarness';

function expectAppError(e: unknown): AppError {
  assert.ok(e instanceof AppError, `expected AppError, got: ${String(e)}`);
  return e;
}

test('authService delegates each call to the right endpoint', async () => {
  const harness = new ApiHarness();
  const service = createAuthService(harness.client);

  harness.respondWith(200, {
    user: {id: 'u1', name: 'A', email: 'a@example.com', role: 'consumer', emailVerified: true},
    accessToken: 't1',
  });
  const session = await service.signIn({email: 'a@example.com', password: 'correct1'});
  assert.equal(session.accessToken, 't1');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/auth/sign-in');

  harness.respondWith(200, {
    user: {id: 'u2', name: 'B', email: 'b@example.com', role: 'merchant', emailVerified: true},
    accessToken: 't2',
  });
  await service.signUp({name: 'B', email: 'b@example.com', password: 'correct1'});
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/auth/sign-up');

  harness.respondWith(204);
  await service.signOut();
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/auth/sign-out');

  harness.respondWith(204);
  await service.requestPasswordReset('b@example.com');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/auth/password-reset/request');
  assert.equal(harness.lastCall().init.body, JSON.stringify({email: 'b@example.com'}));

  harness.respondWith(204);
  await service.resendEmailVerification();
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/auth/email-verification/resend');

  harness.respondWith(200, {
    user: {id: 'u1', name: 'A', email: 'a@example.com', role: 'consumer', emailVerified: true},
    accessToken: 't3',
  });
  await service.getSession();
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/auth/session');
  assert.equal(harness.lastCall().init.method, 'GET');
});

test('authService surfaces backend errors as AppError', async () => {
  const harness = new ApiHarness();
  const service = createAuthService(harness.client);
  harness.respondWith(401, {error: {code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.'}});
  await assert.rejects(service.signIn({email: 'a@example.com', password: 'nope1234'}), (e: unknown) => {
    const err = expectAppError(e);
    assert.equal(err.kind, 'unauthorized');
    assert.equal(err.code, 'INVALID_CREDENTIALS');
    return true;
  });
});
