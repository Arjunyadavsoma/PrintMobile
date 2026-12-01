/**
 * Devices / PrintEXE API — contract v1 (see PRINTEXE_INTEGRATION.md).
 *
 * The Android app is a READ-ONLY status surface over this contract: it
 * never dispatches print jobs, never sends remote commands, and never
 * fabricates device outcomes. Job dispatch (Socket.IO), device-token
 * auth, presigned downloads and SHA-256 verification live in the
 * existing PrintEXE Windows companion — this surface only reflects
 * what the server records.
 */

import {ApiClient} from './client';

export type DeviceConnectionState = 'online' | 'offline' | 'connecting' | 'unknown';

export interface Device {
  id: string;
  name: string;
  connectionState: DeviceConnectionState;
  /** ISO-8601; null when the device never connected. */
  lastSeenAt: string | null;
  capabilities: string[];
  assignedShopId: string | null;
  printerName: string | null;
}

/**
 * Print job states as recorded by the server. Note the distinction the
 * brief requires: `dispatched` (command sent) is NOT `device-acknowledged`,
 * and uncertain outcomes are their own state — never auto-failed or
 * auto-completed.
 */
export type PrintJobState =
  | 'waiting'
  | 'dispatched'
  | 'device-acknowledged'
  | 'printing'
  | 'completed'
  | 'failed'
  | 'uncertain';

export interface PrintJob {
  id: string;
  orderId: string | null;
  orderReference: string | null;
  deviceId: string | null;
  documentName: string | null;
  state: PrintJobState;
  createdAt: string;
  updatedAt: string;
  note: string | null;
}

export interface PairingToken {
  /** One-time token to enter on the PrintEXE Windows side. */
  token: string;
  expiresAt: string;
}

function normalizeConnectionState(value: unknown): DeviceConnectionState {
  return value === 'online' || value === 'offline' || value === 'connecting' ? value : 'unknown';
}

export function normalizePrintJobState(value: unknown): PrintJobState | 'unknown' {
  const states: PrintJobState[] = [
    'waiting',
    'dispatched',
    'device-acknowledged',
    'printing',
    'completed',
    'failed',
    'uncertain',
  ];
  return states.includes(value as never) ? (value as PrintJobState) : 'unknown';
}

function requireDevice(value: unknown): Device {
  const device = value as Partial<Device> | null | undefined;
  if (!device || typeof device.id !== 'string' || typeof device.name !== 'string') {
    throw new TypeError('Devices endpoint returned an invalid payload');
  }
  return {
    id: device.id,
    name: device.name,
    connectionState: normalizeConnectionState(device.connectionState),
    lastSeenAt: typeof device.lastSeenAt === 'string' ? device.lastSeenAt : null,
    capabilities: Array.isArray(device.capabilities) ? device.capabilities : [],
    assignedShopId: typeof device.assignedShopId === 'string' ? device.assignedShopId : null,
    printerName: typeof device.printerName === 'string' ? device.printerName : null,
  };
}

function requirePrintJob(value: unknown): PrintJob {
  const job = value as Partial<PrintJob> | null | undefined;
  if (!job || typeof job.id !== 'string') {
    throw new TypeError('Print jobs endpoint returned an invalid payload');
  }
  return {
    id: job.id,
    orderId: typeof job.orderId === 'string' ? job.orderId : null,
    orderReference: typeof job.orderReference === 'string' ? job.orderReference : null,
    deviceId: typeof job.deviceId === 'string' ? job.deviceId : null,
    documentName: typeof job.documentName === 'string' ? job.documentName : null,
    state: (normalizePrintJobState(job.state) === 'unknown' ? 'uncertain' : job.state) as PrintJobState,
    createdAt: typeof job.createdAt === 'string' ? job.createdAt : '',
    updatedAt: typeof job.updatedAt === 'string' ? job.updatedAt : '',
    note: typeof job.note === 'string' ? job.note : null,
  };
}

function requirePairingToken(value: unknown): PairingToken {
  const token = value as Partial<PairingToken> | null | undefined;
  if (!token || typeof token.token !== 'string') {
    throw new TypeError('Pairing endpoint returned an invalid payload');
  }
  return {
    token: token.token,
    expiresAt: typeof token.expiresAt === 'string' ? token.expiresAt : '',
  };
}

export const devicesApi = {
  async listDevices(client: ApiClient): Promise<Device[]> {
    const data = await client.get<unknown>('/devices');
    const list = data as Partial<{items: Device[]} | Device[]> | null | undefined;
    const items = Array.isArray(list) ? list : list?.items;
    if (!items || !Array.isArray(items)) {
      throw new TypeError('Devices endpoint returned an invalid payload');
    }
    return items.map(requireDevice);
  },

  async getDevice(client: ApiClient, deviceId: string): Promise<Device> {
    const data = await client.get<unknown>(`/devices/${encodeURIComponent(deviceId)}`);
    return requireDevice(data);
  },

  async listDeviceJobs(client: ApiClient, deviceId: string): Promise<PrintJob[]> {
    const data = await client.get<unknown>(`/devices/${encodeURIComponent(deviceId)}/jobs`);
    const list = data as Partial<{items: PrintJob[]} | PrintJob[]> | null | undefined;
    const items = Array.isArray(list) ? list : list?.items;
    if (!items || !Array.isArray(items)) {
      throw new TypeError('Print jobs endpoint returned an invalid payload');
    }
    return items.map(requirePrintJob);
  },

  /** Generate a one-time pairing token to enter in PrintEXE on Windows. */
  async createPairingToken(client: ApiClient): Promise<PairingToken> {
    const data = await client.post<unknown>('/devices/pairing-tokens');
    return requirePairingToken(data);
  },
};
