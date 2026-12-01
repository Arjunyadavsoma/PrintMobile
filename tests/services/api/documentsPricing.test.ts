import test from 'node:test';
import assert from 'node:assert/strict';
import {AppError} from '../../../src/core/errors';
import {documentsApi} from '../../../src/services/api/documents';
import {pricingApi} from '../../../src/services/api/pricing';
import {ApiHarness} from '../../support/apiHarness';

const DOC = {
  id: 'doc-1',
  fileName: 'thesis.pdf',
  sizeBytes: 204800,
  mimeType: 'application/pdf',
  status: 'processing',
  pageCount: null,
  uploadedAt: '2026-12-01T00:00:00Z',
};

test('getDocument normalizes the payload', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {...DOC, status: 'ready', pageCount: 40});
  const doc = await documentsApi.getDocument(harness.client, 'doc-1');
  assert.equal(doc.status, 'ready');
  assert.equal(doc.pageCount, 40);
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/documents/doc-1');
});

test('getDocument maps an unknown server status to unknown, not a crash', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {...DOC, status: 'queued-externally'});
  const doc = await documentsApi.getDocument(harness.client, 'doc-1');
  assert.equal(doc.status, 'unknown');
});

test('deleteDocument issues a DELETE', async () => {
  const harness = new ApiHarness();
  harness.respondWith(204);
  await documentsApi.deleteDocument(harness.client, 'doc-1');
  assert.equal(harness.lastCall().init.method, 'DELETE');
});

test('pollDocument settles on ready with short intervals', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, DOC);
  harness.respondWith(200, DOC);
  harness.respondWith(200, {...DOC, status: 'ready', pageCount: 42});
  const doc = await documentsApi.pollDocument(harness.client, 'doc-1', {intervalMs: 1, timeoutMs: 1000});
  assert.equal(doc.status, 'ready');
  assert.equal(doc.pageCount, 42);
  assert.equal(harness.calls.length, 3);
});

test('pollDocument surfaces failure state honestly', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, DOC);
  harness.respondWith(200, {...DOC, status: 'failed'});
  const doc = await documentsApi.pollDocument(harness.client, 'doc-1', {intervalMs: 1, timeoutMs: 1000});
  assert.equal(doc.status, 'failed');
});

test('pollDocument times out when the server never settles', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, DOC);
  // intervalMs exceeds the whole timeout budget → the first poll aborts.
  await assert.rejects(
    documentsApi.pollDocument(harness.client, 'doc-1', {intervalMs: 100, timeoutMs: 50}),
    (e: unknown) => {
      assert.ok(e instanceof AppError);
      assert.equal(e.kind, 'timeout');
      return true;
    },
  );
});

test('requestQuote posts the full item configuration and returns the quote', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    id: 'quote-9',
    currency: 'INR',
    lines: [{label: '40 pages B&W A4', amount: '₹80.00'}],
    taxes: [{label: 'GST 18%', amount: '₹14.40'}],
    subtotal: '₹80.00',
    total: '₹94.40',
  });
  const quote = await pricingApi.requestQuote(harness.client, {
    shopId: 'shop-1',
    items: [
      {
        documentId: 'doc-1',
        colorMode: 'mixed',
        colorRanges: [{from: 1, to: 4}],
        bwRanges: [],
        paperSize: 'a4',
        sides: 'single',
        copies: 2,
        orientation: 'portrait',
        pageRange: null,
      },
    ],
  });
  assert.equal(quote.id, 'quote-9');
  assert.equal(quote.total, '₹94.40');
  assert.equal(quote.lines[0]?.label, '40 pages B&W A4');
  assert.equal(
    harness.lastCall().url,
    'https://api.printelyx.example/pricing/quote',
  );
  const sent = JSON.parse(harness.lastCall().init.body ?? '{}');
  assert.equal(sent.shopId, 'shop-1');
  assert.equal(sent.items[0]?.colorMode, 'mixed');
});

test('requestQuote rejects malformed quote payloads', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {lines: []}); // missing total
  await assert.rejects(pricingApi.requestQuote(harness.client, {shopId: 's', items: []}), TypeError);
});
