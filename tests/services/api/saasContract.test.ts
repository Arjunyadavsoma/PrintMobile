import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../../src/core/errors';
import {ApiClient} from '../../../src/services/api/client';
import {Http} from '../../../src/core/http';
import {FetchInitLike, FetchLike, HttpResponseLike} from '../../../src/core/http';
import {authApi} from '../../../src/services/api/saas/authApi';
import {shopsApi} from '../../../src/services/api/saas/shopsApi';
import {ordersApi} from '../../../src/services/api/saas/ordersApi';
import {merchantApi} from '../../../src/services/api/saas/merchantApi';
import {devicesApi} from '../../../src/services/api/saas/devicesApi';
import {adminApi} from '../../../src/services/api/saas/adminApi';
import {formatPaiseAsINR} from '../../../src/services/api/saas/types';

const BASE = 'https://saas.example';

/** Fake SaaS: replies with the real envelope and records calls. */
class Saas {
  readonly calls: Array<{url: string; init: FetchInitLike}> = [];
  readonly client: ApiClient;
  private readonly queue: Array<() => HttpResponseLike> = [];

  fetch: FetchLike = async (url, init) => {
    this.calls.push({url, init});
    const respond = this.queue.shift();
    if (!respond) {
      throw new Error('no queued response');
    }
    return respond();
  };

  constructor() {
    this.client = new ApiClient(BASE, new Http({fetchFn: this.fetch}));
  }

  ok(data: unknown): void {
    this.queue.push(() => ({status: 200, json: async () => Promise.resolve({success: true, data})}));
  }

  error(status: number, code: string, message: string, details?: unknown): void {
    this.queue.push(() => ({
      status,
      json: async () => Promise.resolve({success: false, error: details === undefined ? {code, message} : {code, message, details}}),
    }));
  }

  last(): {url: string; init: FetchInitLike} {
    const last = this.calls[this.calls.length - 1];
    assert.ok(last, 'expected at least one call');
    return last;
  }
}

test('formatPaiseAsINR matches the SaaS formatINRFromPaise conventions', () => {
  assert.equal(formatPaiseAsINR(100000), '₹1,000');
  assert.equal(formatPaiseAsINR(9440), '₹94.40');
  assert.equal(formatPaiseAsINR(123456789), '₹12,34,567.89');
  assert.equal(formatPaiseAsINR(null), '—');
});

test('authApi.login posts to the real login route and unwraps the session', async () => {
  const saas = new Saas();
  saas.ok({
    accessToken: 'jwt-access',
    refreshToken: 'jwt-refresh',
    expiresIn: 900,
    user: {id: 'u1', email: 'owner@shop.com', role: 'owner', shopId: 'shop-1'},
  });
  const session = await authApi.login(saas.client, {email: 'owner@shop.com', password: 'secret123'});
  assert.equal(session.user.role, 'owner');
  assert.equal(session.user.shopId, 'shop-1');
  assert.equal(saas.last().url, `${BASE}/api/v1/auth/login`);
  assert.deepEqual(JSON.parse(saas.last().init.body ?? '{}'), {email: 'owner@shop.com', password: 'secret123'});
});

test('authApi.login surfaces SaaS error codes verbatim', async () => {
  const saas = new Saas();
  saas.error(401, 'UNAUTHORIZED', 'Invalid email or password');
  await assert.rejects(authApi.login(saas.client, {email: 'a@b.com', password: 'x'}), (e: unknown) => {
    assert.ok(e instanceof AppError);
    assert.equal(e.kind, 'unauthorized');
    assert.equal(e.code, 'UNAUTHORIZED');
    return true;
  });
});

test('authApi.refresh rotates tokens on the real route', async () => {
  const saas = new Saas();
  saas.ok({accessToken: 'new-a', refreshToken: 'new-r'});
  const tokens = await authApi.refresh(saas.client, 'old-r');
  assert.deepEqual(tokens, {accessToken: 'new-a', refreshToken: 'new-r'});
  assert.equal(saas.last().url, `${BASE}/api/v1/auth/refresh`);
});

test('shopsApi.nearbyShops hits /api/shops/nearby (NOT under /v1) with real query params', async () => {
  const saas = new Saas();
  saas.ok({locatedCount: 1, shops: [], pagination: {page: 1, limit: 20, total: 0, totalPages: 0, hasNext: false, truncated: false}});
  await shopsApi.nearbyShops(saas.client, {latitude: 19.07, longitude: 72.87, radius: 5, openNow: true, sort: 'nearest'});
  assert.equal(
    saas.last().url,
    `${BASE}/api/shops/nearby?lat=19.07&lng=72.87&radius=5&openNow=true&sort=nearest`,
  );
});

test('shopsApi.listShops paginates with limit/offset', async () => {
  const saas = new Saas();
  saas.ok({shops: [], pagination: {limit: 20, offset: 0, hasNext: false, total: 0}});
  await shopsApi.listShops(saas.client, {q: 'campus', limit: 20, offset: 0});
  assert.equal(saas.last().url, `${BASE}/api/v1/shops?q=campus&limit=20&offset=0`);
});

test('ordersApi.checkout sends X-Order-Token on the real route', async () => {
  const saas = new Saas();
  saas.ok({
    orderId: 'o1',
    merchantOrderId: 'checkout-o1',
    amountPaise: 9440,
    currency: 'INR',
    provider: 'upi',
    checkoutUrl: null,
    upiUri: 'upi://pay?pa=shop@upi&am=94.40&cu=INR&tr=x',
    qrPayload: 'upi://pay?pa=shop@upi',
    gatewayOrderId: null,
    publishableKey: null,
    expiresAt: '2026-12-01T07:00:00Z',
  });
  const result = await ordersApi.checkout(saas.client, 'o1', 'order-token-abc');
  assert.equal(result.amountPaise, 9440);
  assert.match(result.upiUri ?? '', /^upi:\/\/pay\?/);
  assert.equal(saas.last().url, `${BASE}/api/v1/orders/o1/checkout`);
  assert.equal(saas.last().init.headers?.['X-Order-Token'], 'order-token-abc');
});

test('ordersApi.submitPayment posts the UTR + declared amount to /o/[token]/payment', async () => {
  const saas = new Saas();
  saas.ok({paymentId: 'pay-1', status: 'SUBMITTED'});
  const result = await ordersApi.submitPayment(saas.client, 'order-token-abc', {
    method: 'upi',
    utr: '123456789012',
    declaredAmountPaise: 9440,
  });
  assert.equal(result.status, 'SUBMITTED');
  assert.equal(saas.last().url, `${BASE}/api/v1/o/order-token-abc/payment`);
  assert.deepEqual(JSON.parse(saas.last().init.body ?? '{}'), {
    method: 'upi',
    utr: '123456789012',
    declaredAmountPaise: 9440,
  });
});

test('ordersApi.initUpload creates the draft order + token via /s/[slug]/uploads/init', async () => {
  const saas = new Saas();
  saas.ok({
    orderId: 'o1',
    orderToken: 'a'.repeat(32),
    fileId: 'f1',
    uploadId: 'u1',
    chunkSize: 2097152,
    status: 'uploaded',
  });
  const result = await ordersApi.initUpload(saas.client, 'campus-print', {
    filename: 'thesis.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 10240,
  });
  assert.equal(result.orderToken.length, 32);
  assert.equal(result.chunkSize, 2097152);
  assert.equal(saas.last().url, `${BASE}/api/v1/s/campus-print/uploads/init`);
});

test('ordersApi.placeOrder posts orderId + orderToken (no invented idempotency header)', async () => {
  const saas = new Saas();
  saas.ok({orderId: 'o1', token: 'a'.repeat(32), pickupCode: '1234', orderNumber: '4821', totalPaise: 9440, pricesChanged: false});
  const result = await ordersApi.placeOrder(saas.client, 'campus-print', {
    orderId: 'o1',
    orderToken: 'a'.repeat(32),
    clientTotalPaise: 9440,
  });
  assert.equal(result.pickupCode, '1234');
  assert.equal(saas.last().url, `${BASE}/api/v1/s/campus-print/orders`);
  assert.equal(saas.last().init.headers?.['Idempotency-Key'], undefined);
});

test('ordersApi PRICES_CHANGED carries the fresh quote in details', async () => {
  const saas = new Saas();
  saas.error(409, 'PRICES_CHANGED', 'Pricing rules changed — review the new total.', {quote: {totalPaise: 11000}});
  await assert.rejects(
    ordersApi.placeOrder(saas.client, 'campus-print', {orderId: 'o1', orderToken: 'a'.repeat(32)}),
    (e: unknown) => {
      assert.ok(e instanceof AppError);
      assert.equal(e.code, 'PRICES_CHANGED');
      assert.deepEqual((e.details as {quote: {totalPaise: number}}).quote, {totalPaise: 11000});
      return true;
    },
  );
});

test('ordersApi.trackOrder fetches guest tracking by token-in-path', async () => {
  const saas = new Saas();
  // The REAL tracking payload is nested ({order, shop, files, tasks,
  // upiIntentUrl, payment, events} — verified against the live SaaS in
  // tests/live/customer-e2e.live.test.ts); trackOrder adapts it to the
  // app's flat TrackedOrder view.
  saas.ok({
    order: {
      id: 'o1',
      orderNumber: '4821',
      status: 'awaiting_payment',
      totalPaise: 9440,
      pickupCode: '1234',
    },
    shop: {name: 'Campus Print', address: 'Pune', phone: '1234', latitude: null, longitude: null},
    files: [],
    events: [],
  });
  const order = await ordersApi.trackOrder(saas.client, 'a'.repeat(32));
  assert.equal(order.status, 'awaiting_payment');
  assert.equal(saas.last().url, `${BASE}/api/v1/o/${'a'.repeat(32)}`);
});

test('merchantApi.listOrders queries /shops/me/orders with status filters', async () => {
  const saas = new Saas();
  saas.ok([]);
  const result = await merchantApi.listOrders(saas.client, {status: 'awaiting_payment', limit: 50, offset: 0});
  assert.equal(result.orders.length, 0);
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/orders?status=awaiting_payment&limit=50&offset=0`);
});

test('merchantApi.resolveJob posts the operator outcome', async () => {
  const saas = new Saas();
  saas.ok({jobId: 'j1', status: 'completed', resolvedAt: '2026-12-01T07:00:00Z', message: 'resolved'});
  const result = await merchantApi.resolveJob(saas.client, 'j1', {outcome: 'completed'});
  assert.equal(result.status, 'completed');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/jobs/j1/resolve`);
});

test('devicesApi.beginPairing returns the 5-minute ticket + deep link', async () => {
  const saas = new Saas();
  const ticketHex = 'b'.repeat(64);
  saas.ok({
    ticket: ticketHex,
    pairingUrl: `printshop://pair?ticket=${ticketHex}&shop=shop-1`,
    expiresAt: '2026-12-01T07:05:00Z',
    shopId: 'shop-1',
  });
  const ticket = await devicesApi.beginPairing(saas.client);
  assert.equal(ticket.ticket, ticketHex);
  assert.match(ticket.pairingUrl, /^printshop:\/\/pair\?ticket=/);
  assert.equal(saas.last().url, `${BASE}/api/v1/companion/pairing/begin`);
});

test('devicesApi.sendCommand issues a real command type to the shop device', async () => {
  const saas = new Saas();
  saas.ok({commandId: 'c1', commandType: 'refresh_printers', status: 'requested', payload: {}, expiresAt: '2026-12-01T07:05:00Z', createdAt: '2026-12-01T07:00:00Z', idempotentReplay: false});
  const receipt = await devicesApi.sendCommand(saas.client, 'device-1', {commandType: 'refresh_printers'});
  assert.equal(receipt.commandType, 'refresh_printers');
  assert.equal(saas.last().url, `${BASE}/api/v1/shops/me/devices/device-1/commands`);
});

test('adminApi.getAnalytics requires and unwraps the platform overview', async () => {
  const saas = new Saas();
  saas.ok({
    platform: {totalShops: 3, activeShops: 2, inactiveShops: 1, totalOrders: 50, ordersByStatus: {}, paidOrders: 40, grossPaidValuePaise: 500000, shopEarningsPaise: 500000, platformRevenuePaise: 0, pendingPaymentVerification: 2, failedOrDisputed: 0},
    shops: [],
    health: {database: 'healthy', storage: 'ok', cache: 'ok', realtime: 'ok', agentsOnline: 1, agentsOffline: 0},
    operations: {},
  });
  const overview = await adminApi.getAnalytics(saas.client);
  assert.equal(overview.platform.totalOrders, 50);
  assert.equal(saas.last().url, `${BASE}/api/v1/admin/analytics`);
});

test('admin analytics rejects malformed payloads (never renders guesses)', async () => {
  const saas = new Saas();
  saas.ok({platform: {totalShops: 1}});
  await assert.rejects(adminApi.getAnalytics(saas.client), TypeError);
});
