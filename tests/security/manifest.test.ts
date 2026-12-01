/**
 * Phase 15.9 — security regression tests for the Android manifest surface.
 * These read the actual manifest sources, so a future change that re-opens
 * a hardened surface fails the build.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const MAIN = readFileSync('android/app/src/main/AndroidManifest.xml', 'utf8');
const DEBUG = readFileSync('android/app/src/debug/AndroidManifest.xml', 'utf8');
const RELEASE = readFileSync('android/app/src/release/AndroidManifest.xml', 'utf8');

test('main manifest: backups are disabled', () => {
  assert.match(MAIN, /android:allowBackup="false"/);
});

test('main manifest: release traffic is HTTPS-only (cleartext blocked)', () => {
  assert.match(MAIN, /android:usesCleartextTraffic="false"/);
});

test('debug manifest alone permits cleartext (metro dev server)', () => {
  assert.match(DEBUG, /android:usesCleartextTraffic="true"/);
  assert.doesNotMatch(MAIN, /android:usesCleartextTraffic="true"/);
});

test('release variant strips dependency-merged legacy permissions', () => {
  for (const permission of [
    'android.permission.WRITE_EXTERNAL_STORAGE',
    'android.permission.READ_EXTERNAL_STORAGE',
    'android.permission.SYSTEM_ALERT_WINDOW',
  ]) {
    assert.ok(
      RELEASE.includes(`android:name="${permission}"`) && RELEASE.includes('tools:node="remove"'),
      `${permission} must be stripped from the release variant`,
    );
  }
});

test('main manifest declares only the justified permission set', () => {
  const declared = [...MAIN.matchAll(/uses-permission android:name="([^"]+)"/g)].map(m => m[1]!);
  assert.deepEqual(
    [...declared].sort(),
    [
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.CAMERA',
      'android.permission.INTERNET',
    ],
    'no new permission lands silently',
  );
});

test('no microphone, contacts, SMS or fine-location permissions anywhere in main', () => {
  for (const forbidden of [
    'android.permission.RECORD_AUDIO',
    'android.permission.READ_CONTACTS',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.READ_SMS',
  ]) {
    assert.ok(!MAIN.includes(forbidden), `${forbidden} must not be requested`);
  }
});

test('exactly one exported activity: the launcher (deep links included)', () => {
  const exported = [...MAIN.matchAll(/<activity[\s\S]*?android:exported="true"/g)].length;
  assert.equal(exported, 1, 'only MainActivity is exported');
  assert.match(MAIN, /android.intent.category.BROWSABLE/);
});
