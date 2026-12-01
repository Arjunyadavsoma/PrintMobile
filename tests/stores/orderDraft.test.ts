import test from 'node:test';
import assert from 'node:assert/strict';
import {allDocumentsReady, anyDocumentPending, useOrderDraftStore} from '../../src/stores/orderDraft';
import {DocumentRecord} from '../../src/services/api/documents';
import {DEFAULT_PRINT_CONFIGURATION} from '../../src/core/printConfig';

function doc(overrides: Partial<DocumentRecord> = {}): DocumentRecord {
  return {
    id: overrides.id ?? 'doc-1',
    fileName: overrides.fileName ?? 'thesis.pdf',
    sizeBytes: 1024,
    mimeType: 'application/pdf',
    status: overrides.status ?? 'ready',
    pageCount: overrides.pageCount ?? 40,
    uploadedAt: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

function resetStore() {
  useOrderDraftStore.getState().reset();
}

test('setShop resets the draft when the shop changes, keeps it when unchanged', () => {
  resetStore();
  useOrderDraftStore.getState().setShop('shop-1');
  useOrderDraftStore.getState().addDocument(doc());
  useOrderDraftStore.getState().setShop('shop-1');
  assert.equal(useOrderDraftStore.getState().documents.length, 1, 'same shop keeps documents');
  useOrderDraftStore.getState().setShop('shop-2');
  assert.equal(useOrderDraftStore.getState().documents.length, 0, 'new shop clears documents');
});

test('addDocument attaches default configuration; updateConfiguration patches it', () => {
  resetStore();
  useOrderDraftStore.getState().addDocument(doc());
  const entry = useOrderDraftStore.getState().documents[0];
  assert.ok(entry);
  assert.deepEqual(entry.configuration, DEFAULT_PRINT_CONFIGURATION);
  useOrderDraftStore.getState().updateConfiguration('doc-1', {copies: 4, colorMode: 'color'});
  const updated = useOrderDraftStore.getState().documents[0];
  assert.ok(updated);
  assert.equal(updated.configuration.copies, 4);
  assert.equal(updated.configuration.colorMode, 'color');
  assert.equal(updated.configuration.paperSize, 'a4', 'unpatched fields keep defaults');
});

test('replaceDocument swaps the server record (processing → ready)', () => {
  resetStore();
  useOrderDraftStore.getState().addDocument(doc({status: 'processing', pageCount: null}));
  useOrderDraftStore.getState().replaceDocument(doc({status: 'ready', pageCount: 120}));
  const entry = useOrderDraftStore.getState().documents[0];
  assert.ok(entry);
  assert.equal(entry.document.status, 'ready');
  assert.equal(entry.document.pageCount, 120);
});

test('upload progress and errors are tracked per document', () => {
  resetStore();
  useOrderDraftStore.getState().addDocument(doc());
  useOrderDraftStore.getState().setUploadProgress('doc-1', 0.5);
  assert.equal(useOrderDraftStore.getState().documents[0]?.uploadProgress, 0.5);
  useOrderDraftStore.getState().setUploadError('doc-1', 'Network failed');
  assert.equal(useOrderDraftStore.getState().documents[0]?.uploadError, 'Network failed');
  assert.equal(useOrderDraftStore.getState().documents[0]?.uploadProgress, null);
  useOrderDraftStore.getState().setUploadProgress('doc-1', null);
  assert.equal(anyDocumentPending(useOrderDraftStore.getState().documents), false);
});

test('allDocumentsReady requires every document ready with a page count', () => {
  resetStore();
  assert.equal(allDocumentsReady([]), false, 'empty draft is not ready');
  useOrderDraftStore.getState().addDocument(doc());
  assert.equal(allDocumentsReady(useOrderDraftStore.getState().documents), true);
  useOrderDraftStore.getState().addDocument(doc({id: 'doc-2', status: 'processing', pageCount: null}));
  assert.equal(allDocumentsReady(useOrderDraftStore.getState().documents), false);
  assert.equal(anyDocumentPending(useOrderDraftStore.getState().documents), true);
  useOrderDraftStore.getState().removeDocument('doc-2');
  assert.equal(allDocumentsReady(useOrderDraftStore.getState().documents), true);
});

test('removeDocument deletes the entry', () => {
  resetStore();
  useOrderDraftStore.getState().addDocument(doc({id: 'a'}));
  useOrderDraftStore.getState().addDocument(doc({id: 'b'}));
  useOrderDraftStore.getState().removeDocument('a');
  assert.deepEqual(
    useOrderDraftStore.getState().documents.map(entry => entry.document.id),
    ['b'],
  );
});
