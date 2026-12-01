import test from 'node:test';
import assert from 'node:assert/strict';
import {ApiClient} from '../../../src/services/api/client';
import {Http} from '../../../src/core/http';
import {FetchInitLike, FetchLike, HttpResponseLike} from '../../../src/core/http';
import {merchantApi} from '../../../src/services/api/saas/merchantApi';
import {devicesApi} from '../../../src/services/api/saas/devicesApi';
import {adminApi} from '../../../src/services/api/saas/adminApi';

const BASE = 'https://saas.example';

class Saas {
  readonly calls: Array<{url: string; init: FetchInitLike}> = [];
  readonly client: ApiClient;
  private readonly queue: Array<() => HttpResponseLike> = [];

  constructor() {
    const saas = this;
    const fetchFn: FetchLike = async (url, init) => {
      saas.calls.push({url, init});
      const respond = saas.queue.shift();
      if (!respond) {
        throw new Error('no queued response');
      }
      return respond();
    };
    this.client = new ApiClient(BASE, new Http({fetchFn}));
  }

  ok(data: unknown): void {
    this.queue.push(() => ({status: 200, json: async () => Promise.resolve({success: true, data})}));
  }

  last(): {url: string; init: FetchInitLike} {
    const last = this.calls[this.calls.length - 1];
    assert.ok(last, 'expected at least one call');
    return last;
  }
}

const ORDER = {
  id: 'o-1',
  shopId: 'shop-1',
  customerToken: 'tok'.padEnd(32, 'x'),
  status: 'awaiting_payment',
  totalAmountPaise: 9440,
  currency: 'INR',
  paymentProvider: null,
  paymentTxnId: null,
  paymentUtr: null,
  paidAt: null,
  customerPhone: null,
  customerName: null,
  notes: null,
  placedAt: null,
  tokenNumber: 'A001',
  orderNumber: '4821',
  pickupCode: '1234',
  subtotalPaise: 9440,
  addonsPaise: 0,
  urgent: false,
  readyAt: null,
  collectedAt: null,
  expiresAt: null,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
};

test('merchantApi.listOrders hits /shops/me/orders with status+pagination', async () => {
  const saas = new Saas();
  saas.ok([ORDER]);
  const result = await merchantApi.listOrders(saas.client, {status: 'awaiting_payment', limit: 50, offset: 0});
  assert.equal(result.orders[0]?.orderNumber, '4821');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/orders?status=awaiting_payment&limit=50&offset=0`);
});

test('merchantApi transitions hit the real per-action endpoints', async () => {
  const saas = new Saas();
  saas.ok({orderId: 'o-1', status: 'printing', dispatched: [{jobId: 'j-1', fileId: 'f-1', created: true}]});
  await merchantApi.startOrder(saas.client, 'o-1');
  assert.equal(saas.last().init.method, 'POST');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/orders/o-1/start`);

  saas.ok({...ORDER, status: 'ready'});
  await merchantApi.markReady(saas.client, 'o-1');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/orders/o-1/ready`);

  saas.ok({...ORDER, status: 'collected'});
  await merchantApi.completeOrder(saas.client, 'o-1');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/orders/o-1/complete`);

  saas.ok({...ORDER, status: 'cancelled'});
  await merchantApi.cancelOrder(saas.client, 'o-1', 'customer request');
  assert.deepEqual(JSON.parse(saas.last().init.body ?? '{}'), {reason: 'customer request'});
});

test('merchantApi.verifyPayment posts the owner decision', async () => {
  const saas = new Saas();
  saas.ok({...ORDER, status: 'paid'});
  const result = await merchantApi.verifyPayment(saas.client, 'o-1', {action: 'verify', txnReference: '123456789012'});
  assert.equal(result.status, 'paid');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/orders/o-1/verify-payment`);
  assert.deepEqual(JSON.parse(saas.last().init.body ?? '{}'), {action: 'verify', txnReference: '123456789012'});
});

test('merchantApi.resolveJob resolves uncertain outcomes (operator only path)', async () => {
  const saas = new Saas();
  saas.ok({jobId: 'j-1', status: 'completed', resolvedAt: '2026-12-01T07:00:00Z', message: 'resolved'});
  const result = await merchantApi.resolveJob(saas.client, 'j-1', {outcome: 'completed'});
  assert.equal(result.status, 'completed');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/jobs/j-1/resolve`);
});

test('merchantApi.confirmPageCount reprices via the real endpoint', async () => {
  const saas = new Saas();
  saas.ok({file: {id: 'f-1', pageCount: 40, pricePaise: 8000, status: 'pending'}, orderTotalPaise: 9440});
  const result = await merchantApi.confirmPageCount(saas.client, 'o-1', 'f-1', 40);
  assert.equal(result.file.pageCount, 40);
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/orders/o-1/files/f-1/page-count`);
  assert.deepEqual(JSON.parse(saas.last().init.body ?? '{}'), {pageCount: 40});
});

test('merchantApi payment events normalize the webhook trail', async () => {
  const saas = new Saas();
  saas.ok([
    {id: 'pe-1', eventType: 'payment.captured', provider: 'razorpay', processingStatus: 'processed', signatureValid: true, receivedAt: '2026-12-01T07:00:00Z', amountPaise: 9440, orderNumber: '4821'},
  ]);
  const events = await merchantApi.listPaymentEvents(saas.client, {limit: 25, offset: 0});
  assert.equal(events[0]?.orderNumber, '4821');
  assert.equal(events[0]?.signatureValid, true);
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/payment-events?limit=25&offset=0`);
});

test('devicesApi.updateDevice PATCHes name/enable; revoke DELETEs', async () => {
  const saas = new Saas();
  saas.ok({id: 'd-1', name: 'Front desk', isEnabled: true, updatedAt: '2026-12-01T07:00:00Z'});
  await devicesApi.updateDevice(saas.client, 'd-1', {isEnabled: false});
  assert.equal(saas.last().init.method, 'PATCH');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/devices/d-1`);

  saas.ok({id: 'd-1', name: 'Front desk', revoked: true, cancelledJobs: 2});
  await devicesApi.revokeDevice(saas.client, 'd-1');
  assert.equal(saas.calls[saas.calls.length - 1]?.init.method, 'DELETE');
});

test('devicesApi.sendCommand issues real command types with payloads', async () => {
  const saas = new Saas();
  saas.ok({commandId: 'c-1', commandType: 'test_print', status: 'requested', payload: {}, expiresAt: '2026-12-01T07:05:00Z', createdAt: '2026-12-01T07:00:00Z', idempotentReplay: false});
  await devicesApi.sendCommand(saas.client, 'd-1', {commandType: 'test_print'});
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/devices/d-1/commands`);
  assert.deepEqual(JSON.parse(saas.last().init.body ?? '{}'), {commandType: 'test_print'});
});

test('adminApi.listShops + listOrders use limit/offset pagination', async () => {
  const saas = new Saas();
  saas.ok({shops: [], pagination: {limit: 100, offset: 0, total: 0}});
  await adminApi.listShops(saas.client, {limit: 100, offset: 0});
  assert.equal(saas.last().url, `${BASE}/api/v1/admin/shops?limit=100&offset=0`);

  saas.ok({orders: [], pagination: {limit: 50, offset: 0, total: 0}});
  await adminApi.listOrders(saas.client, {status: 'paid', limit: 50, offset: 0});
  assert.equal(saas.last().url, `${BASE}/api/v1/admin/orders?status=paid&limit=50&offset=0`);
});

test('adminApi.listAudit reads the accountability trail', async () => {
  const saas = new Saas();
  saas.ok({entries: [{id: 'a-1', shopId: 'shop-1', userId: 'u-1', action: 'order.cancel', entityType: 'order', entityId: 'o-1', createdAt: '2026-12-01T07:00:00Z'}]});
  const entries = await adminApi.listAudit(saas.client, {limit: 100});
  assert.equal(entries[0]?.action, 'order.cancel');
  assert.equal(saas.last().url, `${BASE}/api/v1/admin/audit?limit=100`);
});
