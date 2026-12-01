import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../src/core/errors';
import {getServices, isServicesRegistered, registerServices} from '../../src/services/registry';

test('getServices throws not_configured before registration', () => {
  if (isServicesRegistered()) {
    return; // a previous test in this file registered services; see ordering below
  }
  assert.throws(() => getServices(), (e: unknown) => {
    assert.ok(e instanceof AppError);
    assert.equal(e.kind, 'not_configured');
    return true;
  });
});

test('registerServices makes services resolvable', () => {
  const fake = {fake: true} as unknown as Parameters<typeof registerServices>[0];
  registerServices(fake);
  assert.equal(isServicesRegistered(), true);
  assert.equal(getServices(), fake);
});
