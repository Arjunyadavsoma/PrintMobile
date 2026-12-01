import test from 'node:test';
import assert from 'node:assert/strict';
import {merchantApi} from '../../../src/services/api/merchant';
import {ApiHarness} from '../../support/apiHarness';

const MERCHANT_ORDER = {
  id: 'order-1',
  reference: '#PRX-1024',
  shopId: 'shop-1',
  shopName: 'Campus Print',
  status: 'pending',
  paymentStatus: 'succeeded',
  totalAmount: '₹94.40',
  currency: 'INR',
  items: [],
  timeline: [],
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
  documents: [{documentId: 'doc-1', fileName: 'thesis.pdf', pageCount: 40, downloadUrl: 'https://files.example.com/s/abc'}],
  customerName: 'Arjun Yadav',
  customerPhone: '+911234567890',
  instructions: 'Staple each copy',
};

test('getDashboard normalizes the summary', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    date: '2026-12-01',
    counts: {pending: 3, accepted: 2, processing: 1, ready: 0, completed: 12, rejected: 1, cancelled: 0},
    revenueToday: '₹1240.00',
    currency: 'INR',
    devicesOnline: 1,
    devicesTotal: 2,
    shopOpen: true,
  });
  const summary = await merchantApi.getDashboard(harness.client);
  assert.equal(summary.counts.pending, 3);
  assert.equal(summary.revenueToday, '₹1240.00');
  assert.equal(summary.shopOpen, true);
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/merchant/dashboard');
});

test('listOrders maps status filters; "all" omits the filter', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {items: [MERCHANT_ORDER], nextCursor: null});
  await merchantApi.listOrders(harness.client, {status: 'pending', limit: 30});
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/merchant/orders?status=pending&limit=30');

  harness.respondWith(200, {items: [], nextCursor: null});
  await merchantApi.listOrders(harness.client, {status: 'all'});
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/merchant/orders');
});

test('order transitions hit the right endpoints with the right verbs', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {...MERCHANT_ORDER, status: 'accepted'});
  await merchantApi.acceptOrder(harness.client, 'order-1');
  assert.equal(harness.lastCall().init.method, 'POST');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/merchant/orders/order-1/accept');

  harness.respondWith(200, {...MERCHANT_ORDER, status: 'rejected'});
  await merchantApi.rejectOrder(harness.client, 'order-1', 'File unreadable');
  assert.deepEqual(JSON.parse(harness.lastCall().init.body ?? '{}'), {reason: 'File unreadable'});

  harness.respondWith(200, {...MERCHANT_ORDER, status: 'processing'});
  await merchantApi.updateOrderStatus(harness.client, 'order-1', 'processing');
  assert.equal(harness.lastCall().init.method, 'PATCH');
  assert.deepEqual(JSON.parse(harness.lastCall().init.body ?? '{}'), {status: 'processing'});
});

test('getOrder returns merchant documents and customer info', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, MERCHANT_ORDER);
  const order = await merchantApi.getOrder(harness.client, 'order-1');
  assert.equal(order.documents[0]?.fileName, 'thesis.pdf');
  assert.equal(order.customerName, 'Arjun Yadav');
  assert.equal(order.instructions, 'Staple each copy');
});

test('pricing table round-trip', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    currency: 'INR',
    entries: [{id: 'p-1', label: 'B&W A4', service: 'printing', colorMode: 'bw', paperSize: 'a4', sides: 'single', price: '₹2.00', unit: 'page'}],
  });
  const table = await merchantApi.getPricingTable(harness.client);
  assert.equal(table.entries[0]?.price, '₹2.00');

  harness.respondWith(200, {currency: 'INR', entries: []});
  const saved = await merchantApi.updatePricingEntries(harness.client, [{id: 'p-1', price: '₹2.50'}]);
  assert.equal(saved.entries.length, 0);
  assert.deepEqual(JSON.parse(harness.lastCall().init.body ?? '{}'), {entries: [{id: 'p-1', price: '₹2.50'}]});
});

test('analytics request and normalization', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    from: '2026-11-01',
    to: '2026-12-01',
    currency: 'INR',
    orderCount: 42,
    revenue: '₹12400.00',
    avgOrderValue: '₹295.23',
    completedJobs: 40,
    pendingJobs: 1,
    rejectedJobs: 1,
    series: [{date: '2026-11-15', orders: 6, revenue: '₹1200.00'}],
  });
  const analytics = await merchantApi.getAnalytics(harness.client, {from: '2026-11-01', to: '2026-12-01'});
  assert.equal(analytics.orderCount, 42);
  assert.equal(analytics.series[0]?.orders, 6);
  assert.equal(
    harness.lastCall().url,
    'https://api.printelyx.example/merchant/analytics?from=2026-11-01&to=2026-12-01',
  );
});

test('malformed dashboard payloads are rejected, not rendered', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {counts: null});
  await assert.rejects(merchantApi.getDashboard(harness.client), TypeError);
});
