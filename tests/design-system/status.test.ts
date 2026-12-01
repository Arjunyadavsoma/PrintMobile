import test from 'node:test';
import assert from 'node:assert/strict';
import {
  documentStatusTone,
  ORDER_QUEUE_TABS,
  orderStatusTone,
  paymentStatusTone,
  Tone,
} from '../../src/design-system/status';

test('orderStatusTone maps every known status to a stable tone', () => {
  const expected: Record<string, Tone> = {
    pending: 'warning',
    accepted: 'info',
    processing: 'info',
    ready: 'success',
    completed: 'success',
    rejected: 'danger',
    cancelled: 'neutral',
  };
  for (const [status, tone] of Object.entries(expected)) {
    assert.equal(orderStatusTone(status as never), tone, `status ${status}`);
  }
});

test('unknown order statuses degrade to neutral, never crash', () => {
  assert.equal(orderStatusTone('unknown'), 'neutral');
  assert.equal(orderStatusTone('some-future-status' as never), 'neutral');
});

test('paymentStatusTone', () => {
  assert.equal(paymentStatusTone('pending'), 'warning');
  assert.equal(paymentStatusTone('succeeded'), 'success');
  assert.equal(paymentStatusTone('failed'), 'danger');
  assert.equal(paymentStatusTone('refunded'), 'info');
  assert.equal(paymentStatusTone('unknown'), 'neutral');
});

test('documentStatusTone', () => {
  assert.equal(documentStatusTone('uploaded'), 'info');
  assert.equal(documentStatusTone('processing'), 'warning');
  assert.equal(documentStatusTone('ready'), 'success');
  assert.equal(documentStatusTone('failed'), 'danger');
  assert.equal(documentStatusTone('unknown'), 'neutral');
});

test('merchant queue tabs follow the brief lifecycle order', () => {
  assert.deepEqual(ORDER_QUEUE_TABS, [
    'all',
    'pending',
    'accepted',
    'processing',
    'ready',
    'completed',
    'rejected',
    'cancelled',
  ]);
});
