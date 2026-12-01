import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationsApi} from '../../../src/services/api/notifications';
import {orderMatchesTab, tabToStatuses} from '../../../src/screens/consumer/useOrdersFeed';
import {Order} from '../../../src/services/api/orders';
import {ApiHarness} from '../../support/apiHarness';

function order(status: Order['status']): Order {
  return {
    id: `o-${status}`,
    reference: '#PRX-1',
    shopId: 'shop-1',
    shopName: 'Campus Print',
    status,
    paymentStatus: 'succeeded',
    totalAmount: '₹10.00',
    currency: 'INR',
    items: [],
    timeline: [],
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
}

test('tabToStatuses maps the Orders tab to lifecycle statuses', () => {
  assert.deepEqual(tabToStatuses('active'), ['pending', 'accepted', 'processing', 'ready']);
  assert.deepEqual(tabToStatuses('completed'), ['completed']);
  assert.deepEqual(tabToStatuses('cancelled'), ['cancelled', 'rejected']);
});

test('orderMatchesTab classifies every order status correctly', () => {
  assert.equal(orderMatchesTab(order('pending'), 'active'), true);
  assert.equal(orderMatchesTab(order('accepted'), 'active'), true);
  assert.equal(orderMatchesTab(order('processing'), 'active'), true);
  assert.equal(orderMatchesTab(order('ready'), 'active'), true);
  assert.equal(orderMatchesTab(order('completed'), 'active'), false);
  assert.equal(orderMatchesTab(order('cancelled'), 'active'), false);
  assert.equal(orderMatchesTab(order('rejected'), 'active'), false);
  assert.equal(orderMatchesTab(order('completed'), 'completed'), true);
  assert.equal(orderMatchesTab(order('rejected'), 'cancelled'), true);
  assert.equal(orderMatchesTab(order('cancelled'), 'cancelled'), true);
  assert.equal(orderMatchesTab(order('completed'), 'cancelled'), false);
  assert.equal(orderMatchesTab(order('unknown'), 'active'), false, 'unknown statuses never match a tab');
});

test('listNotifications normalizes payload and unread count', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    items: [
      {id: 'n-1', kind: 'order_ready', title: 'Ready for pickup', body: 'Your order is ready.', read: false, createdAt: '2026-12-01T01:00:00Z', orderId: 'order-1'},
      {id: 'n-2', kind: 'future_kind', title: 'Something new', read: true, createdAt: '2026-12-01T02:00:00Z'},
    ],
    nextCursor: null,
    unreadCount: 1,
  });
  const page = await notificationsApi.listNotifications(harness.client, {limit: 50});
  assert.equal(page.items.length, 2);
  assert.equal(page.items[0]?.kind, 'order_ready');
  assert.equal(page.items[0]?.orderId, 'order-1');
  assert.equal(page.items[1]?.kind, 'unknown', 'unknown kinds degrade honestly');
  assert.equal(page.unreadCount, 1);
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/notifications?limit=50');
});

test('markRead and markAllRead hit the right endpoints', async () => {
  const harness = new ApiHarness();
  harness.respondWith(204);
  await notificationsApi.markRead(harness.client, 'n-1');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/notifications/n-1/read');

  harness.respondWith(204);
  await notificationsApi.markAllRead(harness.client);
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/notifications/read-all');
});

test('preferences round-trip through the service', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {orderUpdates: true, paymentUpdates: false, marketing: false});
  const prefs = await notificationsApi.getPreferences(harness.client);
  assert.equal(prefs.orderUpdates, true);
  assert.equal(prefs.paymentUpdates, false);

  harness.respondWith(200, {orderUpdates: true, paymentUpdates: true, marketing: true});
  const saved = await notificationsApi.updatePreferences(harness.client, {
    orderUpdates: true,
    paymentUpdates: true,
    marketing: true,
  });
  assert.equal(saved.marketing, true);
  assert.equal(harness.lastCall().init.method, 'PATCH');
});

test('registerDevice posts the android platform token', async () => {
  const harness = new ApiHarness();
  harness.respondWith(204);
  await notificationsApi.registerDevice(harness.client, 'fcm-token-1');
  const sent = JSON.parse(harness.lastCall().init.body ?? '{}');
  assert.deepEqual(sent, {platform: 'android', token: 'fcm-token-1'});
});
