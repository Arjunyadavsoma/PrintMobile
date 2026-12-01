/**
 * Phase 15.7 — device/print-agent protocol against the LIVE SaaS.
 *
 * The Android app implements the MERCHANT side (pairing tickets, device
 * management, job monitoring, uncertain-outcome reconciliation). The DEVICE
 * side is PrintEXE (Windows, C#) — it cannot run in this environment, so
 * these tests drive the same HTTP contract with a plain fetch. This is a
 * SIMULATED device (clearly labeled) — it proves the SaaS-side protocol:
 * one-time pairing tickets, device-token auth, no-duplicate-dispatch claim
 * semantics, idempotent status reporting, and uncertain-outcome handling.
 * Physical printing itself stays unverified (no printer hardware).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {LIVE, LIVE_BASE, SEED, liveClient, loginClient, createLiveOrder, makeUtr} from './liveHarness';
import {devicesApi} from '../../src/services/api/saas/devicesApi';
import {merchantApi} from '../../src/services/api/saas/merchantApi';
import {ordersApi} from '../../src/services/api/saas/ordersApi';
import {buildPdf} from './pdfBuilder';

async function deviceFetch(path: string, deviceToken: string, init?: RequestInit): Promise<Response> {
  return fetch(`${LIVE_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${deviceToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
}

/** Simulated PrintEXE completing the pairing handshake (POST /companion/pair). */
async function pairDevice(ticket: string): Promise<{agentId: string; deviceToken: string; shopId: string}> {
  const res = await fetch(`${LIVE_BASE}/api/v1/companion/pair`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      ticket,
      deviceName: 'Printelyx-Live-Simulated-PC',
      version: 'phase15-test',
      os: 'linux-test',
      printerName: 'Simulated Printer',
    }),
  });
  const body = (await res.json()) as {success?: boolean; data?: {agentId: string; deviceToken: string; shopId: string}; error?: {message?: string}};
  if (!res.ok || !body.data) {
    throw new Error(`pair failed: ${res.status} ${body.error?.message ?? ''}`);
  }
  return body.data;
}

let deviceToken = '';
let agentId = '';

// The shop plan entitles ONE paired device (ENTITLEMENT_REQUIRED: multi_device
// on a second pairing), so this file pairs ONCE and reuses the device. Tests
// that need the slot free revoke first. Previous runs may have left a device
// paired — revoke any existing ones before the first pairing.
test('live: pairing ticket is one-time — reusing it is rejected', {skip: !LIVE}, async () => {
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  for (const d of await devicesApi.listDevices(client)) {
    if (d.isEnabled) {
      await devicesApi.revokeDevice(client, d.id).catch(() => undefined);
    }
  }
  const ticket = await devicesApi.beginPairing(client);
  assert.ok(ticket.ticket.length === 64, 'ticket is 64 hex chars');
  assert.ok(ticket.pairingUrl.length > 0, 'pairing URL (deep link) returned with the ticket');
  const first = await pairDevice(ticket.ticket);
  assert.ok(first.deviceToken.length >= 32, 'device token issued once at pairing');
  deviceToken = first.deviceToken;
  agentId = first.agentId;
  // The ticket is consumed: a second pairing attempt must fail.
  const res = await fetch(`${LIVE_BASE}/api/v1/companion/pair`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ticket: ticket.ticket, deviceName: 'Printelyx-Second'}),
  });
  assert.ok(!res.ok, 'consumed pairing ticket is rejected');
});

test('live: device authenticates and heartbeats with the device token', {skip: !LIVE}, async () => {
  assert.ok(deviceToken, 'device paired in the ticket test above');
  const res = await deviceFetch('/api/v1/agents/heartbeat', deviceToken, {
    method: 'POST',
    body: JSON.stringify({capabilities: ['a4', 'bw', 'color']}),
  });
  assert.equal(res.status, 200, 'heartbeat accepted with the device token');
  const bad = await fetch(`${LIVE_BASE}/api/v1/agents/heartbeat`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: '{}',
  });
  assert.equal(bad.status, 401, 'heartbeat without a device token is rejected');
});

let queuedJobId = '';
let v2JobId = '';

/** Creates a confirmed order and returns its NEWLY queued job id. */
async function freshQueuedJob(): Promise<string> {
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const before = new Set((await merchantApi.listJobs(client, 'queued')).jobs.map(j => j.jobId));
  const order = await createLiveOrder(SEED.shopSlug, false);
  await ordersApi.submitPayment(liveClient(), order.orderToken, {
    method: 'upi',
    utr: makeUtr(),
    declaredAmountPaise: order.totalPaise,
  });
  await merchantApi.confirmPayment(client, order.orderId, {action: 'confirm', method: 'upi'});
  const after = (await merchantApi.listJobs(client, 'queued')).jobs.map(j => j.jobId);
  const fresh = after.filter(id => !before.has(id));
  assert.ok(fresh.length >= 1, `confirmation created a new queued job (created ${fresh.length})`);
  return fresh[0]!;
}

test('live: paid order produces a claimable job for the device (setup)', {skip: !LIVE}, async () => {
  queuedJobId = await freshQueuedJob();
});

test('live: claim once succeeds; a second claim never double-dispatches', {skip: !LIVE}, async () => {
  assert.ok(queuedJobId && deviceToken);
  const first = await deviceFetch(`/api/v1/agents/jobs/${encodeURIComponent(queuedJobId)}/claim`, deviceToken, {
    method: 'POST',
  });
  assert.ok(first.ok, `first claim succeeds (status ${first.status})`);
  // THE no-double-print safety rule: a second claim of the same job must fail.
  const second = await deviceFetch(`/api/v1/agents/jobs/${encodeURIComponent(queuedJobId)}/claim`, deviceToken, {
    method: 'POST',
  });
  assert.equal(second.status, 403, 're-claiming a dispatched job is forbidden (no duplicate physical printing)');
  const body = (await second.json()) as {error?: {message?: string}};
  assert.match(body.error?.message ?? '', /already being printed/i);
});

test('live: v2 flow — the printing report atomically claims a queued job', {skip: !LIVE}, async () => {
  assert.ok(deviceToken);
  v2JobId = await freshQueuedJob();
  const report = (body: string) =>
    deviceFetch(`/api/v1/agents/jobs/${encodeURIComponent(v2JobId)}/status`, deviceToken, {method: 'POST', body});
  const printing = await report(JSON.stringify({status: 'printing', attempt: 1}));
  assert.ok(printing.ok, `printing report accepted (${printing.status})`);
  const printingBody = (await printing.json()) as {data?: {applied?: boolean; skipped?: boolean; reason?: string}};
  assert.notEqual(printingBody.data?.skipped, true, `printing report applied (reason: ${printingBody.data?.reason ?? 'none'})`);
  // Duplicate (taskId, attempt) report is absorbed — not applied twice.
  const duplicate = await report(JSON.stringify({status: 'printing', attempt: 1}));
  assert.ok(duplicate.ok);
  const dupBody = (await duplicate.json()) as {data?: {applied?: boolean; idempotent?: boolean; reason?: string}};
  assert.equal(dupBody.data?.applied, false, 'duplicate (taskId, attempt) report is not applied twice');
});

test('live: an UNCERTAIN print outcome is preserved — never auto-retried', {skip: !LIVE}, async () => {
  assert.ok(v2JobId && deviceToken);
  // The device loses connectivity mid-print; on reconnect it cannot know
  // whether the sheet came out. The protocol REQUIRES an uncertain state.
  const uncertain = await deviceFetch(
    `/api/v1/agents/jobs/${encodeURIComponent(v2JobId)}/status`,
    deviceToken,
    {method: 'POST', body: JSON.stringify({status: 'needs_review', lastError: 'uncertain print outcome', attempt: 2})},
  );
  assert.ok(uncertain.ok, `uncertain outcome accepted (${uncertain.status})`);
  const uncertainBody = (await uncertain.json()) as {data?: {skipped?: boolean; reason?: string}};
  assert.notEqual(uncertainBody.data?.skipped, true, `needs_review applied (reason: ${uncertainBody.data?.reason ?? 'none'})`);
  // A claim of a needs_review job must NOT be an automatic retry.
  const retryClaim = await deviceFetch(
    `/api/v1/agents/jobs/${encodeURIComponent(v2JobId)}/claim`,
    deviceToken,
    {method: 'POST'},
  );
  assert.ok(!retryClaim.ok, 'the system never auto-reprints an uncertain job — operator reconciliation only');
});

test('live: the operator resolves the uncertain job explicitly', {skip: !LIVE}, async () => {
  assert.ok(v2JobId);
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  const resolved = await merchantApi.resolveJob(client, v2JobId, {
    outcome: 'completed',
    note: 'live E2E reconciliation — sheet verified by operator',
  });
  assert.equal(resolved.jobId, v2JobId);
  assert.ok(resolved.status.length > 0, `resolved to ${resolved.status}`);
});

test('live: a revoked device token is immediately rejected', {skip: !LIVE}, async () => {
  assert.ok(agentId && deviceToken);
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  await devicesApi.revokeDevice(client, agentId);
  const after = await deviceFetch('/api/v1/agents/heartbeat', deviceToken, {method: 'POST', body: '{}'});
  assert.equal(after.status, 401, 'revoked device token no longer authenticates');
});

test('live: the app-sent merchant command still reaches the device queue', {skip: !LIVE}, async () => {
  // Merchant side sends a real command type; the simulated device reads the
  // heartbeat-adjacent command surface. (Command payload types are the real
  // SaaS set from devicesApi — verified in the unit tier; here we only check
  // the merchant surface accepts a real command for a live device.)
  const {client} = await loginClient(SEED.ownerEmail, SEED.password);
  // Free the one-device entitlement (the previous test revoked the token —
  // ensure the row is gone) before pairing the test device.
  for (const d of await devicesApi.listDevices(client)) {
    if (d.isEnabled) {
      await devicesApi.revokeDevice(client, d.id).catch(() => undefined);
    }
  }
  const ticket2 = await devicesApi.beginPairing(client);
  const paired2 = await pairDevice(ticket2.ticket);
  const receipt = await devicesApi.sendCommand(client, paired2.agentId, {
    commandType: 'refresh_printers',
    payload: {reason: 'live E2E'},
  });
  assert.ok(receipt.commandId, 'command accepted for the live device');
});
