import test from 'node:test';
import assert from 'node:assert/strict';
import {allFilesReady, anyFilePending, useOrderDraftStore, DraftFile} from '../../src/stores/orderDraft';

function file(overrides: Omit<DraftFile, 'spec'>): DraftFile {
  return {...overrides, spec: null};
}

function reset() {
  useOrderDraftStore.getState().reset();
}

test('setSlug resets the draft when the shop changes, keeps it when unchanged', () => {
  reset();
  useOrderDraftStore.getState().setSlug('campus-print');
  useOrderDraftStore.getState().addFile(file({fileId: 'f1', fileName: 'thesis.pdf', sizeBytes: 1024, status: 'ready', uploadProgress: null, failReason: null, pageCount: 40, localUri: null, mimeType: 'application/pdf'}));
  useOrderDraftStore.getState().setSlug('campus-print');
  assert.equal(useOrderDraftStore.getState().files.length, 1, 'same slug keeps files');
  useOrderDraftStore.getState().setSlug('other-shop');
  assert.equal(useOrderDraftStore.getState().files.length, 0, 'new slug clears files');
});

test('attachInit binds the server-created draft order identity', () => {
  reset();
  useOrderDraftStore.getState().setSlug('campus-print');
  useOrderDraftStore.getState().attachInit('order-1', 'a'.repeat(32));
  assert.equal(useOrderDraftStore.getState().orderId, 'order-1');
  assert.equal(useOrderDraftStore.getState().orderToken, 'a'.repeat(32));
});

test('updateFile and updateSpec patch per-file state', () => {
  reset();
  useOrderDraftStore.getState().setSlug('s');
  useOrderDraftStore.getState().addFile(file({fileId: 'f1', fileName: 'a.pdf', sizeBytes: 10, status: 'uploading', uploadProgress: 0.5, failReason: null, pageCount: null, localUri: 'file://a', mimeType: 'application/pdf'}));
  useOrderDraftStore.getState().updateFile('f1', {status: 'ready', pageCount: 12});
  assert.equal(useOrderDraftStore.getState().files[0]?.status, 'ready');
  useOrderDraftStore.getState().updateSpec('f1', {copies: 3, sides: 'DOUBLE'});
  const spec = useOrderDraftStore.getState().files[0]?.spec;
  assert.equal(spec?.copies, 3);
  assert.equal(spec?.sides, 'DOUBLE');
  assert.equal(spec?.paperSize, 'a4', 'spec defaults hold for unpatched fields');
});

test('allFilesReady requires server-verified page counts on every file', () => {
  reset();
  assert.equal(allFilesReady([]), false);
  useOrderDraftStore.getState().setSlug('s');
  useOrderDraftStore.getState().addFile(file({fileId: 'f1', fileName: 'a.pdf', sizeBytes: 10, status: 'ready', uploadProgress: null, failReason: null, pageCount: 20, localUri: null, mimeType: 'application/pdf'}));
  assert.equal(allFilesReady(useOrderDraftStore.getState().files), true);
  useOrderDraftStore.getState().addFile(file({fileId: 'f2', fileName: 'b.pdf', sizeBytes: 10, status: 'needs_review', uploadProgress: null, failReason: null, pageCount: null, localUri: null, mimeType: 'application/pdf'}));
  assert.equal(allFilesReady(useOrderDraftStore.getState().files), false, 'null page count blocks pricing');
  assert.equal(anyFilePending(useOrderDraftStore.getState().files), false);
  useOrderDraftStore.getState().updateFile('f2', {status: 'uploading', uploadProgress: 0.1});
  assert.equal(anyFilePending(useOrderDraftStore.getState().files), true);
});

test('removeFile deletes the entry', () => {
  reset();
  useOrderDraftStore.getState().setSlug('s');
  useOrderDraftStore.getState().addFile(file({fileId: 'a', fileName: 'a.pdf', sizeBytes: 1, status: 'ready', uploadProgress: null, failReason: null, pageCount: 1, localUri: null, mimeType: 'application/pdf'}));
  useOrderDraftStore.getState().addFile(file({fileId: 'b', fileName: 'b.pdf', sizeBytes: 1, status: 'ready', uploadProgress: null, failReason: null, pageCount: 1, localUri: null, mimeType: 'application/pdf'}));
  useOrderDraftStore.getState().removeFile('a');
  assert.deepEqual(
    useOrderDraftStore.getState().files.map(entry => entry.fileId),
    ['b'],
  );
});
