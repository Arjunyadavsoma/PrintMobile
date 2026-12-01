import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../../src/core/errors';
import {ordersApi} from '../../../src/services/api/orders';
import {paymentsApi} from '../../../src/services/api/payments';
import {ApiHarness} from '../../support/apiHarness';

const ORDER = {
  id: 'order-1',
  reference: '#PRX-1024',
  shopId: 'shop-1',
  shopName: 'Campus Print',
  status: 'accepted',
  paymentStatus: 'succeeded',
  totalAmount: '₹94.40',
  currency: 'INR',
  items: [
    {
      documentId: 'doc-1',
      fileName: 'thesis.pdf',
      pageCount: 40,
      colorMode: 'mixed',
      colorRanges: [{from: 1, to: 4}],
      bwRanges: [],
      paperSize: 'a4',
      sides: 'single',
      copies: 2,
      orientation: 'portrait',
    },
  ],
  timeline: [{status: 'pending', at: '2026-12-01T00:00:00Z'}, {status: 'accepted', at: '2026-12-01T00:01:00Z'}],
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:01:00Z',
};

test('createOrder posts with an idempotency key and validates input', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, ORDER);
  const order = await ordersApi.createOrder(
    harness.client,
    {
      shopId: 'shop-1',
      quoteId: 'quote-9',
      items: [
        {
          documentId: 'doc-1',
          colorMode: 'bw',
          colorRanges: [],
          bwRanges: [],
          paperSize: 'a4',
          sides: 'single',
          copies: 1,
          orientation: 'portrait',
          pageRange: null,
        },
      ],
    },
    'idem-key-1',
  );
  assert.equal(order.id, 'order-1');
  assert.equal(order.status, 'accepted');
  assert.equal(harness.lastCall().init.headers?.['Idempotency-Key'], 'idem-key-1');
  const sent = JSON.parse(harness.lastCall().init.body ?? '{}');
  assert.equal(sent.quoteId, 'quote-9');
});

test('createOrder refuses empty orders client-side', async () => {
  const harness = new ApiHarness();
  await assert.rejects(ordersApi.createOrder(harness.client, {shopId: 's', quoteId: null, items: []}, 'k'), (e: unknown) => {
    assert.ok(e instanceof AppError);
    assert.equal(e.kind, 'validation');
    return true;
  });
});

test('listOrders encodes the status filter and paginates', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {items: [ORDER], nextCursor: 'c-2'});
  const page = await ordersApi.listOrders(harness.client, {status: 'processing'});
  assert.equal(page.items.length, 1);
  assert.equal(page.nextCursor, 'c-2');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/orders?status=processing');
});

test('getOrder and cancelOrder hit the right endpoints', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, ORDER);
  await ordersApi.getOrder(harness.client, 'order-1');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/orders/order-1');

  harness.respondWith(200, {...ORDER, status: 'cancelled'});
  const cancelled = await ordersApi.cancelOrder(harness.client, 'order-1', 'Wrong pages');
  assert.equal(cancelled.status, 'cancelled');
  assert.equal(harness.lastCall().init.method, 'POST');
  assert.equal(harness.lastCall().init.body, JSON.stringify({reason: 'Wrong pages'}));
});

test('unknown server statuses degrade to unknown, never fake a known state', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {...ORDER, status: 'packing', paymentStatus: 'maybe'});
  const order = await ordersApi.getOrder(harness.client, 'order-1');
  assert.equal(order.status, 'unknown');
  assert.equal(order.paymentStatus, 'unknown');
});

test('initiatePayment returns the hosted approval URL', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {paymentId: 'pay-7', approvalUrl: 'https://pay.example.com/7', expiresAt: null});
  const intent = await paymentsApi.initiatePayment(harness.client, {orderId: 'order-1', method: 'upi'}, 'idem-2');
  assert.equal(intent.paymentId, 'pay-7');
  assert.equal(harness.lastCall().init.headers?.['Idempotency-Key'], 'idem-2');
  assert.equal(JSON.parse(harness.lastCall().init.body ?? '{}').method, 'upi');
});

test('verifyPayment is server-authoritative and carries the order state', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {paymentId: 'pay-7', status: 'succeeded', order: ORDER});
  const verification = await paymentsApi.verifyPayment(harness.client, 'pay-7');
  assert.equal(verification.status, 'succeeded');
  assert.equal(verification.order?.id, 'order-1');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/payments/pay-7/verify');
});

test('malformed payment payloads are rejected', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {paymentId: 'pay-7'}); // missing approvalUrl
  await assert.rejects(paymentsApi.initiatePayment(harness.client, {orderId: 'o', method: 'upi'}, 'k'), TypeError);
});
