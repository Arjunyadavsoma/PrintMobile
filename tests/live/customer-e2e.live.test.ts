/**
 * Phase 15.5 — customer ordering end to end, against the LIVE SaaS:
 * discovery → guest chunked upload (2 MiB boundary) → server-authoritative
 * page counting → specs → server quote (integer paise) → placement →
 * checkout → guest tracking with the order token. Never mocked.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVE, LIVE_BASE, SEED, liveClient, putChunk, ensureShopPricing} from './liveHarness';
import {buildPdf} from './pdfBuilder';
import {shopsApi} from '../../src/services/api/saas/shopsApi';
import {ordersApi, CHUNK_SIZE} from '../../src/services/api/saas/ordersApi';
import {AppError} from '../../src/core/errors';

test('live warm-up: customer routes respond', {skip: !LIVE}, async () => {
  for (const [method, path] of [
    ['GET', '/api/v1/shops'],
    ['GET', `/api/v1/shops/${SEED.shopSlug}`],
    ['POST', `/api/v1/s/${SEED.shopSlug}/uploads/init`],
    ['POST', `/api/v1/s/${SEED.shopSlug}/uploads/complete`],
    ['PUT', `/api/v1/s/${SEED.shopSlug}/specs`],
    ['POST', `/api/v1/s/${SEED.shopSlug}/quote`],
    ['POST', `/api/v1/s/${SEED.shopSlug}/orders`],
    ['GET', '/api/v1/o/0000000000000000000000000000'],
  ] as const) {
    const res = await fetch(`${LIVE_BASE}${path}`, {
      method,
      headers: {'Content-Type': 'application/json'},
      body: method === 'GET' ? undefined : '{}',
    });
    assert.ok(res.status > 0, `${path} responded`);
  }
});

test('live: guest discovers the seeded shops', {skip: !LIVE}, async () => {
  const client = liveClient();
  const page = await shopsApi.listShops(client, {limit: 10, offset: 0});
  const slugs = page.shops.map(s => s.slug);
  assert.ok(slugs.includes(SEED.shopSlug), 'seeded shop is listed');
  assert.ok(slugs.includes(SEED.otherShopSlug), 'second seeded shop is listed');
});

test('live: shop info detail endpoint works for guests', {skip: !LIVE}, async () => {
  const client = liveClient();
  const info = await shopsApi.getShopInfo(client, SEED.shopSlug);
  assert.ok(info && typeof info.slug === 'string');
});

// Shared state for the golden guest flow (tests run sequentially in-file).
let init: Awaited<ReturnType<typeof ordersApi.initUpload>> | null = null;
let pdf: Buffer | null = null;

test('live: guest upload init creates a draft order + token + session', {skip: !LIVE}, async () => {
  const client = liveClient();
  pdf = buildPdf(2, CHUNK_SIZE + 512 * 1024); // 2 pages, > 2 MiB → crosses the chunk boundary
  init = await ordersApi.initUpload(client, SEED.shopSlug, {
    filename: 'printelyx-live-e2e.pdf',
    mimeType: 'application/pdf',
    sizeBytes: pdf.byteLength,
  });
  assert.ok(init.orderId, 'draft order id');
  assert.ok(init.orderToken.length >= 32, 'guest order token is a long secret');
  assert.ok(init.uploadId.length > 0, 'upload session id');
  assert.ok(init.chunkSize === CHUNK_SIZE, `chunk size is the 2 MiB protocol constant (got ${init.chunkSize})`);
});

test('live: chunked upload in 2 MiB slices works and is idempotent on retry', {skip: !LIVE}, async () => {
  assert.ok(init && pdf);
  const slices: Array<[number, Uint8Array]> = [];
  for (let index = 0, off = 0; off < pdf.byteLength; index++, off += init.chunkSize) {
    slices.push([index, pdf.subarray(off, Math.min(off + init.chunkSize, pdf.byteLength))]);
  }
  assert.ok(slices.length >= 2, 'fixture genuinely crosses the chunk boundary');
  let sentSoFar = 0;
  for (const [index, bytes] of slices) {
    const ack = await putChunk(SEED.shopSlug, init.uploadId, index, bytes);
    assert.equal(ack.status, 200, `chunk ${index} accepted`);
    assert.equal(ack.duplicated, false, 'first upload is not a duplicate');
    // receivedBytes is the CUMULATIVE session total (verified against the
    // live API: 2,097,152 + 525,186 → 2,622,338).
    sentSoFar += bytes.byteLength;
    assert.equal(ack.receivedBytes, sentSoFar, 'cumulative received bytes');
    // Retry the same chunk with the same checksum — must be an idempotent no-op
    // that does NOT double-count.
    const retry = await putChunk(SEED.shopSlug, init.uploadId, index, bytes);
    assert.equal(retry.status, 200);
    assert.equal(retry.duplicated, true, 're-upload with the same checksum is a no-op');
    assert.equal(retry.receivedBytes, sentSoFar, 'idempotent retry does not double-count');
  }
  const status = await ordersApi.uploadSessionStatus(liveClient(), SEED.shopSlug, init.uploadId);
  assert.equal(status.complete, true, 'all chunks received');
  assert.equal(status.missingChunks.length, 0);
});

test('live: conflicting re-upload of a chunk is rejected with CHUNK_CONFLICT', {skip: !LIVE}, async () => {
  assert.ok(init && pdf);
  const different = Buffer.concat([pdf.subarray(0, 1024), Buffer.from('different bytes')]);
  const ack = await putChunk(SEED.shopSlug, init.uploadId, 0, different.subarray(0, 1024));
  assert.equal(ack.status, 409, 'same index + different checksum conflicts');
  assert.equal(ack.errorCode, 'CHUNK_CONFLICT');
});

test('live: server counts the real pages (authoritative, not client-declared)', {skip: !LIVE}, async () => {
  assert.ok(init);
  const client = liveClient();
  const completed = await ordersApi.completeUpload(client, SEED.shopSlug, {uploadId: init.uploadId, wait: true});
  assert.equal(completed.status, 'ready', `file status ready (failReason: ${completed.failReason ?? 'none'})`);
  // buildPdf(2, …) is a genuine 2-page PDF parsed by pdf-lib on the server.
  const tracked = await ordersApi.trackOrder(client, init.orderToken);
  const file = tracked.files.find(f => f.id === init!.fileId);
  assert.ok(file, 'tracked order lists the file');
  assert.equal(file?.pageCount, 2, 'server counted exactly 2 pages');
});

test('live: server quote is authoritative and integer-paise', {skip: !LIVE}, async () => {
  assert.ok(init);
  const client = liveClient();
  const spec = await ordersApi.putSpecs(client, SEED.shopSlug, {
    orderId: init.orderId,
    orderToken: init.orderToken,
    fileId: init.fileId,
    copies: 1,
    sides: 'SINGLE',
    pagesPerSheet: 1,
    paperSize: 'A4',
    paperType: 'PLAIN',
  });
  assert.equal(spec.pageModes.length, 2, '2 page modes');
  const quote = await ordersApi.requestQuote(client, SEED.shopSlug, {
    files: [
      {
        fileId: init.fileId,
        spec: {copies: 1, sides: 'SINGLE', pagesPerSheet: 1, paperSize: 'A4', paperType: 'PLAIN', collate: true, pageModes: spec.pageModes},
      },
    ],
  });
  assert.equal(quote.ruleMissing, false, 'seeded A4 BW rule matched');
  assert.equal(quote.totalPaise, 400, '2 pages × 200 paise (A4 BW single-sided slab)');
  assert.ok(Number.isInteger(quote.totalPaise), 'paise is an integer — no floating-point currency');
  assert.equal(quote.lines[0]?.perPagePaise, 200);
});

test('live: placement returns pickup refs and is idempotent', {skip: !LIVE}, async () => {
  assert.ok(init);
  const client = liveClient();
  const input = {orderId: init.orderId, orderToken: init.orderToken, customerName: 'Printelyx Live E2E'};
  const placed = await ordersApi.placeOrder(client, SEED.shopSlug, input);
  assert.ok(placed.pickupCode, 'pickup code');
  assert.ok(placed.orderNumber, 'order number');
  assert.equal(placed.totalPaise, 400, 'placed total equals the server quote');
  const again = await ordersApi.placeOrder(client, SEED.shopSlug, input);
  assert.equal(again.orderId, placed.orderId, 're-placement is idempotent');
  assert.equal(again.pickupCode, placed.pickupCode);
});

test('live: checkout returns UPI payment instructions matching the total', {skip: !LIVE}, async () => {
  assert.ok(init);
  // Real merchant gate: pricing configured (the C5 page-count gate passes
  // via auto_extracted — see tools/local-saas/fix-data.mjs + the SaaS P1
  // finding in docs/phase-15/07-printexe-integration.md).
  await ensureShopPricing(SEED.shopSlug);
  const checkout = await ordersApi.checkout(liveClient(), init.orderId, init.orderToken);
  assert.equal(checkout.amountPaise, 400, 'checkout amount equals the placed total');
  assert.equal(checkout.currency, 'INR');
  assert.ok(checkout.upiUri?.startsWith('upi://pay?') ?? checkout.checkoutUrl ?? checkout.qrPayload, 'UPI intent / QR present');
});

test('live: guest tracking works by token only; a wrong token is rejected', {skip: !LIVE}, async () => {
  assert.ok(init);
  const client = liveClient();
  const tracked = await ordersApi.trackOrder(client, init.orderToken);
  assert.equal(tracked.totalPaise, 400);
  assert.equal(tracked.files.length, 1);
  // Unauthorized access: a different (unknown) token must not reveal orders.
  await assert.rejects(
    ordersApi.trackOrder(client, `${init.orderToken.slice(0, -1)}x`),
    (err: unknown) => {
      assert.equal((err as AppError).kind, 'not_found');
      return true;
    },
  );
});

test('live: tracking does not accept another order\'s token on this order', {skip: !LIVE}, async () => {
  assert.ok(init);
  const client = liveClient();
  // A second, separate guest order — tokens are not interchangeable.
  const second = await ordersApi.initUpload(client, SEED.shopSlug, {
    filename: 'printelyx-live-second.pdf',
    mimeType: 'application/pdf',
    sizeBytes: buildPdf(1).byteLength,
  });
  assert.notEqual(second.orderToken, init.orderToken, 'each guest order gets its own token');
  // The second order's token cannot touch the first order's checkout route.
  await assert.rejects(
    ordersApi.checkout(client, init.orderId, second.orderToken),
    () => true,
  );
});
