/**
 * Phase 15.5E — payment flow against the LIVE SaaS.
 *
 * The model (verified from src/lib/orders/order-flow.ts): the customer
 * submits a 12-digit UTR as *evidence*; the order only becomes paid when the
 * SHOP OWNER verifies it server-side. A client callback alone never marks an
 * order paid — asserted here against the real backend.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVE, SEED, liveClient, loginClient, createLiveOrder, makeUtr, LiveOrder} from './liveHarness';
import {ordersApi} from '../../src/services/api/saas/ordersApi';
import {merchantApi} from '../../src/services/api/saas/merchantApi';
import {AppError} from '../../src/core/errors';

let order: LiveOrder | null = null;

test('live: place a real order to pay (setup)', {skip: !LIVE}, async () => {
  order = await createLiveOrder(SEED.shopSlug, false);
  assert.ok(order.orderToken);
});

test('live: submitting the UTR alone does NOT mark the order paid', {skip: !LIVE}, async () => {
  assert.ok(order);
  const client = liveClient();
  const submitted = await ordersApi.submitPayment(client, order.orderToken, {
    method: 'upi',
    utr: makeUtr(),
    declaredAmountPaise: order.totalPaise,
  });
  assert.ok(submitted.paymentId, 'payment id returned');
  assert.equal(
    submitted.status === 'SUBMITTED' || submitted.status === 'PENDING',
    true,
    'submission stays pending — awaiting merchant verification',
  );
  const tracked = await ordersApi.trackOrder(client, order.orderToken);
  assert.ok(tracked.payment?.status === 'SUBMITTED' || tracked.payment?.status === 'PENDING',
    `payment stays unverified until the owner confirms (got ${tracked.payment?.status})`);
  assert.equal(tracked.paidAt, null, 'no paidAt timestamp from a client-side claim');
});

test('live: a wrong declared amount is not silently accepted', {skip: !LIVE}, async () => {
  assert.ok(order);
  const client = liveClient();
  await assert.rejects(
    ordersApi.submitPayment(client, order.orderToken, {
      method: 'upi',
      utr: makeUtr(),
      declaredAmountPaise: order.totalPaise - 100,
    }),
    (err: unknown) => {
      const e = err as AppError;
      assert.ok(e.kind.length > 0 && e.kind !== 'unauthorized', 'rejected with a real error kind');
      return true;
    },
  );
});

test('live: the OWNER verifying the UTR is what marks the order paid', {skip: !LIVE}, async () => {
  assert.ok(order);
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const confirmed = await merchantApi.confirmPayment(client, order.orderId, {action: 'confirm', method: 'upi'});
  assert.ok(confirmed.status === 'queued' || confirmed.status === 'paid',
    `confirmation moved the order forward (got ${confirmed.status})`);
  const tracked = await ordersApi.trackOrder(liveClient(), order.orderToken);
  assert.ok(tracked.paidAt, 'paidAt set after server-side confirmation');
  assert.equal(tracked.payment?.status, 'CONFIRMED', 'payment row CONFIRMED');
});

test('live: duplicate verification is idempotent or cleanly rejected — never double-applied', {skip: !LIVE}, async () => {
  assert.ok(order);
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const trackedBefore = await ordersApi.trackOrder(liveClient(), order.orderToken);
  try {
    await merchantApi.confirmPayment(client, order.orderId, {action: 'confirm', method: 'upi'});
  } catch {
    // A clean rejection of the second verification is equally correct.
  }
  const trackedAfter = await ordersApi.trackOrder(liveClient(), order.orderToken);
  assert.equal(trackedAfter.paidAt, trackedBefore.paidAt, 'paidAt unchanged by duplicate verification');
  assert.equal(trackedAfter.totalPaise, trackedBefore.totalPaise, 'total unchanged');
});
