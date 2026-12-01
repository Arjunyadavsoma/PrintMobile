import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_UPLOAD_BYTES, validateUploadFile} from '../../src/core/uploadValidation';

test('validateUploadFile accepts supported types within limits', () => {
  assert.equal(validateUploadFile('thesis.pdf', 1024, 'application/pdf'), null);
  assert.equal(validateUploadFile('scan.JPG', 1024, 'image/jpeg'), null);
  assert.equal(validateUploadFile('photo.png', 5 * 1024 * 1024, 'image/png'), null);
});

test('validateUploadFile rejects unsupported extensions', () => {
  assert.match(validateUploadFile('doc.docx', 1024, 'application/msword') ?? '', /only PDF, JPG and PNG/);
  assert.match(validateUploadFile('virus.exe', 10, 'application/x-msdownload') ?? '', /only PDF, JPG and PNG/);
});

test('validateUploadFile rejects files over the limit', () => {
  assert.match(validateUploadFile('big.pdf', MAX_UPLOAD_BYTES + 1, 'application/pdf') ?? '', /25 MB/);
});

test('validateUploadFile rejects empty files', () => {
  assert.match(validateUploadFile('empty.pdf', 0, 'application/pdf') ?? '', /empty/);
});
