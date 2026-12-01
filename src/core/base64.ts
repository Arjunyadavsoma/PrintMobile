/* eslint-disable no-bitwise -- base64 decoding is bit math by definition */
/**
 * Base64 helpers for binary chunk handling — pure, unit tested.
 * react-native-fs reads binary chunks as base64; the chunk uploader hashes
 * the decoded bytes (SHA-256) and sends them as data-URI bodies.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Decode a base64 string to bytes (no whitespace padding assumptions beyond =). */
export function base64ToBytes(input: string): Uint8Array {
  const clean = input.replace(/[\r\n\s=]+$/g, m => (m.includes('=') ? '' : m)).replace(/[^A-Za-z0-9+/]/g, '');
  const length = clean.length;
  const remaining = length % 4;
  const byteLength = Math.floor(length / 4) * 3 + (remaining === 2 ? 1 : remaining === 3 ? 2 : 0);
  const bytes = new Uint8Array(byteLength);
  let position = 0;
  for (let i = 0; i + 3 < length; i += 4) {
    const a = ALPHABET.indexOf(clean[i] ?? '');
    const b = ALPHABET.indexOf(clean[i + 1] ?? '');
    const c = ALPHABET.indexOf(clean[i + 2] ?? '');
    const d = ALPHABET.indexOf(clean[i + 3] ?? '');
    bytes[position++] = (a << 2) | (b >> 4);
    bytes[position++] = ((b & 15) << 4) | (c >> 2);
    bytes[position++] = ((c & 3) << 6) | d;
  }
  if (remaining === 2) {
    const a = ALPHABET.indexOf(clean[length - 2] ?? '');
    const b = ALPHABET.indexOf(clean[length - 1] ?? '');
    bytes[position++] = (a << 2) | (b >> 4);
  } else if (remaining === 3) {
    const a = ALPHABET.indexOf(clean[length - 3] ?? '');
    const b = ALPHABET.indexOf(clean[length - 2] ?? '');
    const c = ALPHABET.indexOf(clean[length - 1] ?? '');
    bytes[position++] = (a << 2) | (b >> 4);
    bytes[position++] = ((b & 15) << 4) | (c >> 2);
  }
  return bytes;
}

/* eslint-enable no-bitwise */
