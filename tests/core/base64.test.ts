import test from 'node:test';
import assert from 'node:assert/strict';
import {sha256} from 'js-sha256';
import {base64ToBytes} from '../../src/core/base64';

test('base64ToBytes decodes known vectors', () => {
  assert.deepEqual(Array.from(base64ToBytes('')), []);
  assert.deepEqual(Array.from(base64ToBytes('AAEC')), [0, 1, 2]);
  assert.deepEqual(Array.from(base64ToBytes('aGVsbG8=')), Array.from(Buffer.from('hello')));
  assert.deepEqual(Array.from(base64ToBytes('aGVsbG8h')), Array.from(Buffer.from('hello!')));
});

test('base64ToBytes round-trips binary chunks (2 MiB boundaries)', () => {
  const bytes = new Uint8Array(2 * 1024 * 1024 + 7);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = (i * 31 + 7) & 0xff;
  }
  const b64 = Buffer.from(bytes).toString('base64');
  const decoded = base64ToBytes(b64);
  assert.equal(decoded.length, bytes.length);
  assert.deepEqual(Array.from(decoded), Array.from(bytes));
});

test('chunk checksums match hashing the decoded bytes', () => {
  const b64 = Buffer.from('binary chunk bytes').toString('base64');
  assert.equal(sha256(base64ToBytes(b64)), sha256(Buffer.from('binary chunk bytes')));
});
