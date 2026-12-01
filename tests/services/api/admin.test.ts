import test from 'node:test';
import assert from 'node:assert/strict';
import {adminApi} from '../../../src/services/api/admin';
import {ApiHarness} from '../../support/apiHarness';

test('getOverview normalizes stats and health', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    totalCustomers: 1200,
    totalMerchants: 45,
    totalOrders: 8900,
    verifiedPayments: 8750,
    pendingDisputes: 2,
    systemHealth: 'healthy',
  });
  const overview = await adminApi.getOverview(harness.client);
  assert.equal(overview.totalCustomers, 1200);
  assert.equal(overview.systemHealth, 'healthy');
  assert.equal(overview.pendingDisputes, 2);
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/admin/overview');
});

test('getOverview degrades unknown health values', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {systemHealth: 'on-fire', notes: 'DB replica lag'});
  const overview = await adminApi.getOverview(harness.client);
  assert.equal(overview.systemHealth, 'unknown');
  assert.equal(overview.notes, 'DB replica lag');
});

test('listShops applies search and status filters', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {items: []});
  await adminApi.listShops(harness.client, {search: 'campus', status: 'verified'});
  assert.equal(
    harness.lastCall().url,
    'https://api.printelyx.example/admin/shops?search=campus&status=verified',
  );

  harness.respondWith(200, {items: []});
  await adminApi.listShops(harness.client, {status: 'all'});
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/admin/shops');
});

test('shop verification and suspension hit the right endpoints', async () => {
  const harness = new ApiHarness();
  harness.respondWith(204);
  await adminApi.setShopVerification(harness.client, 'shop-1', true);
  assert.equal(harness.lastCall().init.method, 'PATCH');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/admin/shops/shop-1/verification');
  assert.deepEqual(JSON.parse(harness.lastCall().init.body ?? '{}'), {verified: true});

  harness.respondWith(204);
  await adminApi.setShopSuspension(harness.client, 'shop-1', true);
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/admin/shops/shop-1/suspension');
  assert.deepEqual(JSON.parse(harness.lastCall().init.body ?? '{}'), {suspended: true});
});

test('listUsers filters by role and normalizes unknown roles', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    items: [
      {id: 'u-1', name: 'A', email: 'a@example.com', role: 'merchant', accountStatus: 'active'},
      {id: 'u-2', name: 'B', email: 'b@example.com', role: 'space-marine', accountStatus: 'hibernating'},
    ],
  });
  const users = await adminApi.listUsers(harness.client, {role: 'merchant'});
  assert.equal(users[0]?.role, 'merchant');
  assert.equal(users[1]?.role, 'unknown', 'unknown roles degrade honestly');
  assert.equal(users[1]?.accountStatus, 'unknown');
});

test('listOrders and listPayments normalize status axes', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    items: [
      {id: 'o-1', reference: '#PRX-1', shopName: 'Campus Print', status: 'ready', paymentStatus: 'succeeded', totalAmount: '₹10.00', currency: 'INR'},
    ],
  });
  const orders = await adminApi.listOrders(harness.client, {search: 'PRX-1'});
  assert.equal(orders[0]?.status, 'ready');
  assert.equal(orders[0]?.paymentStatus, 'succeeded');

  harness.respondWith(200, {
    items: [{id: 'p-1', orderReference: '#PRX-1', amount: '₹10.00', currency: 'INR', status: 'refunded', method: 'upi', refundStatus: 'complete'}],
  });
  const payments = await adminApi.listPayments(harness.client);
  assert.equal(payments[0]?.status, 'refunded');
  assert.equal(payments[0]?.refundStatus, 'complete');
});

test('malformed admin payloads are rejected', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {items: 'not-a-list'});
  await assert.rejects(adminApi.listShops(harness.client), TypeError);
});
