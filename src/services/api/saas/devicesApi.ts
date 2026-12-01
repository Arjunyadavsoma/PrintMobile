/**
 * SaaS device / PrintEXE pairing API — REAL contract (Phase 14.1).
 * Source: printshop-saas src/app/api/v1/shops/me/devices/**,
 * src/app/api/v1/companion/pairing/begin/route.ts,
 * src/app/api/v1/companion/pair/route.ts,
 * src/lib/queue/device-health.ts (90 s rule), CONTRACT_VERSION 1.2 in
 * src/lib/contracts/companion.ts.
 */

import {ApiClient} from '../client';
import {DeviceHealth, DeviceCommandStatus, DeviceCommandType, PrintJobStatus} from './types';

export interface MerchantDevice {
  id: string;
  name: string;
  isOnline: boolean;
  isEnabled: boolean;
  lastSeenAt: string | null;
  printerName: string | null;
  version: string | null;
  os: string | null;
  createdAt: string;
}

export interface DeviceDetail {
  device: {
    id: string;
    name: string;
    isOnline: boolean;
    isEnabled: boolean;
    health: DeviceHealth;
    lastSeenAt: string | null;
    printerName: string | null;
    version: string | null;
    os: string | null;
    kind: 'PC' | 'MOBILE';
    platform: string | null;
    appVersion: string | null;
    capabilities: unknown;
    agentName: string | null;
    createdAt: string;
    updatedAt: string;
  };
  printers: Array<{
    id: string;
    systemName: string;
    displayName: string;
    supportsColor: boolean;
    supportsDuplex: boolean;
    paperSizes: string[];
    status: string;
    enabled: boolean;
    lastSeenAt: string | null;
  }>;
  activeTasks: Array<{id: string; status: PrintJobStatus; claimLeaseExpiresAt: string | null; version: number}>;
  commands: Array<{
    id: string;
    commandType: DeviceCommandType;
    status: DeviceCommandStatus;
    payload: unknown;
    result: unknown;
    expiresAt: string;
    deliveredAt: string | null;
    executedAt: string | null;
    createdAt: string;
  }>;
}

export interface PairingTicket {
  /** 64-hex single-use ticket — shown once, 5-minute expiry. */
  ticket: string;
  pairingUrl: string;
  expiresAt: string;
  shopId: string;
}

export interface DeviceCommandReceipt {
  commandId: string;
  commandType: DeviceCommandType;
  status: DeviceCommandStatus;
  payload: unknown;
  idempotencyKey?: string | null;
  expiresAt: string;
  createdAt: string;
  idempotentReplay: boolean;
}

export const devicesApi = {
  async listDevices(client: ApiClient): Promise<MerchantDevice[]> {
    const data = await client.get<unknown>('/api/v1/shops/me/devices');
    const devices = (data as {devices?: unknown[]} | null)?.devices;
    if (!devices || !Array.isArray(devices)) {
      throw new TypeError('Devices endpoint returned an invalid payload');
    }
    return devices.map(device => {
      const d = device as Partial<MerchantDevice>;
      if (!d || typeof d.id !== 'string' || typeof d.name !== 'string') {
        throw new TypeError('Devices endpoint returned an invalid device');
      }
      return d as MerchantDevice;
    });
  },

  async getDevice(client: ApiClient, deviceId: string): Promise<DeviceDetail> {
    const data = await client.get<unknown>(`/api/v1/shops/me/devices/${encodeURIComponent(deviceId)}`);
    const detail = data as Partial<DeviceDetail> | null;
    if (!detail?.device || typeof detail.device.id !== 'string') {
      throw new TypeError('Device detail returned an invalid payload');
    }
    return detail as DeviceDetail;
  },

  /** Owner-only: rename / enable-disable. */
  async updateDevice(
    client: ApiClient,
    deviceId: string,
    patch: {name?: string; isEnabled?: boolean},
  ): Promise<{id: string; name: string; isEnabled: boolean; updatedAt: string}> {
    const data = await client.patch<unknown>(`/api/v1/shops/me/devices/${encodeURIComponent(deviceId)}`, patch);
    const result = data as {id?: string; name?: string; isEnabled?: boolean; updatedAt?: string} | null;
    if (!result || typeof result.id !== 'string') {
      throw new TypeError('Device update returned an invalid payload');
    }
    return result as {id: string; name: string; isEnabled: boolean; updatedAt: string};
  },

  /** Owner-only: revoke a device; its queued jobs are requeued. */
  async revokeDevice(client: ApiClient, deviceId: string): Promise<{id: string; name: string; revoked: boolean; cancelledJobs: number}> {
    const data = await client.request<unknown>({method: 'DELETE', path: `/api/v1/shops/me/devices/${encodeURIComponent(deviceId)}`});
    const result = data as {id?: string; revoked?: boolean} | null;
    if (!result || result.revoked !== true) {
      throw new TypeError('Device revoke returned an invalid payload');
    }
    return result as {id: string; name: string; revoked: boolean; cancelledJobs: number};
  },

  async sendCommand(
    client: ApiClient,
    deviceId: string,
    input: {commandType: DeviceCommandType; payload?: Record<string, unknown>; idempotencyKey?: string},
  ): Promise<DeviceCommandReceipt> {
    const data = await client.post<unknown>(`/api/v1/shops/me/devices/${encodeURIComponent(deviceId)}/commands`, input);
    const receipt = data as Partial<DeviceCommandReceipt> | null;
    if (!receipt || typeof receipt.commandId !== 'string') {
      throw new TypeError('Device command returned an invalid payload');
    }
    return receipt as DeviceCommandReceipt;
  },

  async rotateDeviceToken(
    client: ApiClient,
    deviceId: string,
    reason?: string,
  ): Promise<{id: string; name: string; deviceToken: string; rotatedAt: string}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/devices/${encodeURIComponent(deviceId)}/rotate-token`, reason ? {reason} : {});
    const result = data as {id?: string; deviceToken?: string; rotatedAt?: string} | null;
    if (!result || typeof result.deviceToken !== 'string') {
      throw new TypeError('Token rotation returned an invalid payload');
    }
    return result as {id: string; name: string; deviceToken: string; rotatedAt: string};
  },

  /**
   * Begin pairing: mints a single-use 64-hex ticket + printshop://pair deep
   * link (5-minute expiry). The ticket is displayed once and entered into
   * PrintEXE on the shop's Windows PC (verified protocol, CONTRACT_VERSION 1.2).
   */
  async beginPairing(client: ApiClient): Promise<PairingTicket> {
    const data = await client.post<unknown>('/api/v1/companion/pairing/begin');
    const ticket = data as Partial<PairingTicket> | null;
    if (!ticket || typeof ticket.ticket !== 'string' || typeof ticket.pairingUrl !== 'string') {
      throw new TypeError('Pairing begin returned an invalid payload');
    }
    return ticket as PairingTicket;
  },
};
