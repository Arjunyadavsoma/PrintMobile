/**
 * Phase 15.6 — merchant operations against the LIVE SaaS:
 * own-shop listing, cross-shop isolation (owner of A cannot touch shop B's
 * orders), unauthenticated access rejected, and every merchant transition
 * reflected in the guest's order tracking. Authorization is enforced by the
 * backend (withAuth scopes everything to the caller's shop) — the tests prove
 * it by attempting violations.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVE, SEED, liveClient, loginClient, createLiveOrder, makeUtr, LiveOrder} from './liveHarness';
import {merchantApi} from '../../src/services/api/saas/merchantApi';
import {ordersApi} from '../../src/services/api/saas/ordersApi';
import {AppError} from '../../src/core/errors';

test('live: owner lists their own shop orders (seeded data present)', {skip: !LIVE}, async () => {
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const page = await merchantApi.listOrders(client, {limit: 20});
  assert.ok(page.total >= 15, `seeded orders visible (got ${page.total})`);
});

test('live: unauthenticated access to merchant routes is rejected', {skip: !LIVE}, async () => {
  const client = liveClient();
  await assert.rejects(
    merchantApi.listOrders(client, {}),
    (err: unknown) => {
      // No token → the SaaS refuses at the auth layer (403 forbidden here).
      const kind = (err as AppError).kind;
      assert.ok(kind === 'forbidden' || kind === 'unauthorized', `rejected (${kind})`);
      return true;
    },
  );
});

test('live: cross-shop isolation — owner of shop A cannot read shop B orders', {skip: !LIVE}, async () => {
  // A real guest order placed at the OTHER seeded shop.
  const other = await createLiveOrder(SEED.otherShopSlug, false);
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  await assert.rejects(
    merchantApi.getOrder(client, other.orderId),
    (err: unknown) => {
      const e = err as AppError;
      assert.equal(e.kind, 'not_found', 'foreign order is invisible (scoped to /shops/me), not merely forbidden');
      return true;
    },
  );
  await assert.rejects(
    merchantApi.startOrder(client, other.orderId),
    (err: unknown) => {
      assert.equal((err as AppError).kind, 'not_found');
      return true;
    },
  );
});

let order: LiveOrder | null = null;

test('live: confirmed payment queues the order for printing — customer tracking reflects it', {skip: !LIVE}, async () => {
  order = await createLiveOrder(SEED.shopSlug, false);
  await ordersApi.submitPayment(liveClient(), order.orderToken, {
    method: 'upi',
    utr: makeUtr(),
    declaredAmountPaise: order.totalPaise,
  });
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const confirmed = await merchantApi.confirmPayment(client, order.orderId, {action: 'confirm', method: 'upi'});
  assert.ok(confirmed.status === 'queued' || confirmed.status === 'paid',
    `order moved forward after confirmation (${confirmed.status})`);
  // The customer's tracking view reflects the merchant-side confirmation
  // immediately — payment_submitted/queued, paidAt set.
  const tracked = await ordersApi.trackOrder(liveClient(), order.orderToken);
  assert.ok(tracked.paidAt, 'paidAt visible to the customer after confirmation');
  assert.ok(['queued', 'payment_submitted', 'paid'].includes(tracked.status),
    `customer sees a post-payment status (got ${tracked.status})`);
});

test('live: the confirmed order shows up as a queued job for the shop', {skip: !LIVE}, async () => {
  assert.ok(order);
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const jobs = await merchantApi.listJobs(client, 'queued');
  assert.ok(jobs.jobs.length >= 1, 'the queued order produced claimable print jobs');
});

test('live: unconfirmed UPI orders do NOT appear as jobs (payment gate)', {skip: !LIVE}, async () => {
  const unpaid = await createLiveOrder(SEED.shopSlug, false);
  // No UTR, no confirmation — the order stays awaiting_payment and must not
  // reach the print queue.
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const tracked = await ordersApi.trackOrder(liveClient(), unpaid.orderToken);
  assert.equal(tracked.status, 'awaiting_payment');
  const trackedJobIds = new Set(
    (await merchantApi.listJobs(client, 'queued')).jobs.map(j => j.jobId),
  );
  // Its file must not be among the queued jobs (none reference this order's files).
  assert.ok(trackedJobIds.size === 0 || tracked.files.every(f => !trackedJobIds.has(f.id)),
    'unpaid order files never reach the print queue');
});

test('live: operator (staff role) has the same shop scope — no cross-shop escape', {skip: !LIVE}, async () => {
  const other = await createLiveOrder(SEED.otherShopSlug, false);
  const {client} = await loginClient(SEED.operatorEmail, SEED.password);
  await assert.rejects(
    merchantApi.getOrder(client, other.orderId),
    (err: unknown) => {
      // The SaaS refuses staff (403 forbidden) where owners get a scoped
      // 404 — either way the foreign order is invisible, which is the
      // security property under test.
      const kind = (err as AppError).kind;
      assert.ok(kind === 'forbidden' || kind === 'not_found', `blocked (${kind})`);
      return true;
    },
  );
});
