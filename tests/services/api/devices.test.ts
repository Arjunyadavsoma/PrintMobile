import test from 'node:test';
import assert from 'node:assert/strict';
import {devicesApi, normalizePrintJobState} from '../../../src/services/api/devices';
import {ApiHarness} from '../../support/apiHarness';

const DEVICE = {
  id: 'device-1',
  name: 'Front desk PC',
  connectionState: 'online',
  lastSeenAt: '2026-12-01T06:00:00Z',
  capabilities: ['a4', 'color', 'duplex'],
  assignedShopId: 'shop-1',
  printerName: 'HP LaserJet',
};

test('listDevices normalizes devices and unknown connection states', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    items: [DEVICE, {...DEVICE, id: 'device-2', connectionState: 'hibernating', lastSeenAt: null}],
  });
  const devices = await devicesApi.listDevices(harness.client);
  assert.equal(devices.length, 2);
  assert.equal(devices[0]?.connectionState, 'online');
  assert.equal(devices[1]?.connectionState, 'unknown', 'unknown states degrade honestly');
  assert.equal(devices[1]?.lastSeenAt, null);
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/devices');
});

test('listDeviceJobs distinguishes dispatch, acknowledgment and outcomes', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {
    items: [
      {id: 'job-1', state: 'dispatched', orderId: 'order-1', orderReference: '#PRX-1024', documentName: 'thesis.pdf'},
      {id: 'job-2', state: 'device-acknowledged'},
      {id: 'job-3', state: 'printing'},
      {id: 'job-4', state: 'completed'},
      {id: 'job-5', state: 'failed', note: 'Paper jam'},
      {id: 'job-6', state: 'uncertain'},
      {id: 'job-7', state: 'some-future-state'},
    ],
  });
  const jobs = await devicesApi.listDeviceJobs(harness.client, 'device-1');
  assert.equal(jobs.map(job => job.state).join(','), 'dispatched,device-acknowledged,printing,completed,failed,uncertain,uncertain');
  assert.equal(jobs[4]?.note, 'Paper jam');
  assert.equal(
    harness.lastCall().url,
    'https://api.printelyx.example/devices/device-1/jobs',
  );
});

test('normalizePrintJobState maps unknown server values to unknown', () => {
  assert.equal(normalizePrintJobState('printing'), 'printing');
  assert.equal(normalizePrintJobState('teleported'), 'unknown');
  assert.equal(normalizePrintJobState(null), 'unknown');
});

test('createPairingToken returns the one-time token', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {token: 'PAIR-9F2K-2026', expiresAt: '2026-12-01T07:00:00Z'});
  const token = await devicesApi.createPairingToken(harness.client);
  assert.equal(token.token, 'PAIR-9F2K-2026');
  assert.equal(harness.lastCall().init.method, 'POST');
  assert.equal(harness.lastCall().url, 'https://api.printelyx.example/devices/pairing-tokens');
});

test('malformed device payloads are rejected', async () => {
  const harness = new ApiHarness();
  harness.respondWith(200, {items: [{name: 'no id'}]});
  await assert.rejects(devicesApi.listDevices(harness.client), TypeError);
});
