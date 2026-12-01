import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../src/core/errors';
import {createCheckoutStore, CheckoutDeps} from '../../src/stores/checkout';
import {Order} from '../../src/services/api/orders';

const ORDER: Order = {
  id: 'order-1',
  reference: '#PRX-1024',
  shopId: 'shop-1',
  shopName: 'Campus Print',
  status: 'pending',
  paymentStatus: 'pending',
  totalAmount: '₹94.40',
  currency: 'INR',
  items: [
    {documentId: 'doc-1', fileName: 'thesis.pdf', pageCount: 40, colorMode: 'bw', colorRanges: [], bwRanges: [], paperSize: 'a4', sides: 'single', copies: 1, orientation: 'portrait'},
  ],
  timeline: [],
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
};

interface Script {
  createOrderError?: Error;
  initiateError?: Error;
  openUrlResult?: boolean;
  verifications: Array<{status: 'pending' | 'succeeded' | 'failed'}>;
}

function makeDeps(script: Script) {
  let createdOrders = 0;
  let initiations = 0;
  const deps: CheckoutDeps = {
    async createOrder() {
      createdOrders += 1;
      if (script.createOrderError) {
        throw script.createOrderError;
      }
      return ORDER;
    },
    async initiatePayment() {
      initiations += 1;
      if (script.initiateError) {
        throw script.initiateError;
      }
      return {paymentId: 'pay-1', approvalUrl: 'https://pay.example.com/pay-1', expiresAt: null};
    },
    async verifyPayment() {
      const next = script.verifications.shift() ?? {status: 'pending' as const};
      return {paymentId: 'pay-1', status: next.status, order: null};
    },
    async openUrl() {
      return script.openUrlResult ?? true;
    },
    async delay() {
      return Promise.resolve(); // instant tests
    },
  };
  return {deps, orderCount: () => createdOrders, initiationCount: () => initiations};
}

const INPUT = {
  shopId: 'shop-1',
  quoteId: null,
  items: [
    {
      documentId: 'doc-1',
      colorMode: 'bw' as const,
      colorRanges: [],
      bwRanges: [],
      paperSize: 'a4' as const,
      sides: 'single' as const,
      copies: 1,
      orientation: 'portrait' as const,
      pageRange: null,
    },
  ],
};

test('happy path: order created once, payment verified by the server', async () => {
  const {deps, orderCount} = makeDeps({verifications: [{status: 'succeeded'}]});
  const store = createCheckoutStore(deps);
  await store.getState().start(INPUT, 'upi', {maxVerificationAttempts: 3});
  assert.equal(store.getState().phase, 'succeeded');
  assert.equal(orderCount(), 1, 'order must be created exactly once');
  assert.equal(store.getState().order?.id, 'order-1');
});

test('order creation failure surfaces the error without payment attempts', async () => {
  const {deps, initiationCount} = makeDeps({
    createOrderError: new AppError('validation', 'The price changed. Please re-check your order.'),
    verifications: [],
  });
  const store = createCheckoutStore(deps);
  await store.getState().start(INPUT, 'upi');
  assert.equal(store.getState().phase, 'failed');
  assert.equal(store.getState().order, null, 'no order was created');
  assert.equal(initiationCount(), 0);
  assert.equal(store.getState().error?.message, 'The price changed. Please re-check your order.');
});

test('failed verification is a failure — never presented as success', async () => {
  const {deps} = makeDeps({verifications: [{status: 'failed'}]});
  const store = createCheckoutStore(deps);
  await store.getState().start(INPUT, 'upi', {maxVerificationAttempts: 2});
  assert.equal(store.getState().phase, 'failed');
  assert.ok(store.getState().order, 'the order persists for retry');
});

test('exhausted verification budget lands in pending-verification, not success', async () => {
  const {deps} = makeDeps({verifications: [{status: 'pending'}, {status: 'pending'}]});
  const store = createCheckoutStore(deps);
  await store.getState().start(INPUT, 'upi', {maxVerificationAttempts: 2});
  assert.equal(store.getState().phase, 'pending-verification');
});

test('checkAgain resolves a pending payment to succeeded', async () => {
  const {deps} = makeDeps({verifications: [{status: 'pending'}, {status: 'succeeded'}]});
  const store = createCheckoutStore(deps);
  await store.getState().start(INPUT, 'upi', {maxVerificationAttempts: 1});
  assert.equal(store.getState().phase, 'pending-verification');
  await store.getState().checkAgain({maxVerificationAttempts: 1});
  assert.equal(store.getState().phase, 'succeeded');
});

test('retryPayment re-initiates without re-creating the order', async () => {
  const {deps, orderCount, initiationCount} = makeDeps({verifications: [{status: 'succeeded'}]});
  const store = createCheckoutStore(deps);
  store.setState({phase: 'failed', order: ORDER, paymentId: 'pay-1', lastMethod: 'upi'});
  await store.getState().retryPayment('card', {maxVerificationAttempts: 1});
  assert.equal(store.getState().phase, 'succeeded');
  assert.equal(orderCount(), 0, 'no duplicate order creation');
  assert.equal(initiationCount(), 1);
});

test('failing to open the approval URL fails honestly with the order intact', async () => {
  const {deps} = makeDeps({openUrlResult: false, verifications: []});
  const store = createCheckoutStore(deps);
  await store.getState().start(INPUT, 'upi');
  assert.equal(store.getState().phase, 'failed');
  assert.ok(store.getState().order, 'order exists for retry');
  assert.ok(store.getState().error?.message.includes('payment page'));
});

test('busy phases ignore a second start (no duplicate submissions)', async () => {
  const {deps} = makeDeps({verifications: [{status: 'pending'}, {status: 'succeeded'}]});
  const store = createCheckoutStore(deps);
  store.setState({phase: 'verifying'});
  await store.getState().start(INPUT, 'upi');
  assert.equal(store.getState().phase, 'verifying', 'second start was ignored');
});
