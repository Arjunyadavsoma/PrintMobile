import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_FILE_BYTES, MAX_ORDER_BYTES, exceedsOrderBudget, validateUploadFile} from '../../src/core/uploadValidation';

test('validateUploadFile accepts the REAL SaaS file types', () => {
  for (const name of ['thesis.pdf', 'scan.JPG', 'photo.png', 'shot.webp', 'pic.heic', 'report.docx', 'old.doc', 'deck.pptx', 'sheet.xlsx']) {
    assert.equal(validateUploadFile(name, 1024), null, name);
  }
});

test('validateUploadFile rejects unsupported extensions with the real list', () => {
  assert.match(validateUploadFile('doc.exe', 1024) ?? '', /supported types/);
  assert.match(validateUploadFile('archive.zip', 1024) ?? '', /supported types/);
});

test('validateUploadFile enforces the real 50 MB per-file limit', () => {
  assert.equal(validateUploadFile('ok.pdf', MAX_FILE_BYTES), null);
  assert.match(validateUploadFile('big.pdf', MAX_FILE_BYTES + 1) ?? '', /50 MB/);
});

test('validateUploadFile rejects empty files', () => {
  assert.match(validateUploadFile('empty.pdf', 0) ?? '', /empty/);
});

test('exceedsOrderBudget guards the real 200 MB order limit', () => {
  assert.equal(exceedsOrderBudget(0, MAX_ORDER_BYTES), false);
  assert.equal(exceedsOrderBudget(1, MAX_ORDER_BYTES), true);
  assert.equal(exceedsOrderBudget(MAX_ORDER_BYTES - 1000, 2000), true);
});
