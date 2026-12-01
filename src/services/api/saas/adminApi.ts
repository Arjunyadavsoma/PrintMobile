/**
 * SaaS admin API — REAL contract (Phase 14.1).
 * Source: printshop-saas src/app/api/v1/admin/**. Requires role 'admin'.
 */

import {ApiClient} from '../client';
import {OrderStatus} from './types';

export interface AdminOverview {
  platform: {
    totalShops: number;
    activeShops: number;
    inactiveShops: number;
    totalOrders: number;
    ordersByStatus: Partial<Record<OrderStatus, number>>;
    paidOrders: number;
    grossPaidValuePaise: number;
    shopEarningsPaise: number;
    platformRevenuePaise: number;
    pendingPaymentVerification: number;
    failedOrDisputed: number;
  };
  shops: Array<{shopId: string; shopName: string; orders: number; paidOrders: number; revenuePaise: number}>;
  health: {
    database: string;
    storage: string;
    cache: string;
    realtime: string;
    agentsOnline: number;
    agentsOffline: number;
  };
  operations: {
    printQueue?: {byStatus: Record<string, number>; held: number; needsReview: number; claimedByMobile: number} | {error: string};
    paymentWebhooks?: {received: number; signatureRejected: number; processingFailed: number} | {error: string};
    devices?: {total: number; enabled: number; online: number; staleHeartbeatMs: number | null} | {error: string};
  };
}

export interface AdminShopRecord {
  id: string;
  name: string;
  slug: string;
  upiId: string;
  ownerUserId: string;
  ownerEmail: string;
  paymentProvider: string;
  address: string;
  phone: string;
  timezone: string;
  isActive: boolean;
  subscriptionTier: string;
  createdAt: string;
  updatedAt: string;
  pricingSummaries: {bwA4PerPage: number; colorA4PerPage: number; minOrderValue: number};
  stats: {orderCount: number; paidOrders: number; paidSalesPaise: number; agentsOnline: number; agentsTotal: number};
}

export interface AdminOrderRecord {
  id: string;
  shopId: string;
  shopName: string;
  shopSlug: string;
  customerToken: string;
  status: OrderStatus;
  totalAmountPaise: number;
  currency: string;
  paymentProvider: string | null;
  paymentTxnId: string | null;
  paidAt: string | null;
  customerPhone: string | null;
  createdAt: string;
  updatedAt: string;
}

export const adminApi = {
  async getAnalytics(client: ApiClient, date?: string): Promise<AdminOverview> {
    const data = await client.get<unknown>('/api/v1/admin/analytics', date ? {date} : undefined);
    const overview = data as Partial<AdminOverview> | null;
    if (!overview?.platform || typeof overview.platform.totalOrders !== 'number') {
      throw new TypeError('Admin analytics returned an invalid payload');
    }
    return overview as AdminOverview;
  },

  async listAudit(
    client: ApiClient,
    query: {limit?: number} = {},
  ): Promise<Array<{id: string; shopId: string | null; userId: string | null; action: string; entityType: string | null; entityId: string | null; createdAt: string}>> {
    const data = await client.get<unknown>('/api/v1/admin/audit', {limit: query.limit});
    const entries = (data as {entries?: unknown[]} | null)?.entries;
    if (!entries || !Array.isArray(entries)) {
      throw new TypeError('Admin audit returned an invalid payload');
    }
    return entries as Array<{id: string; shopId: string | null; userId: string | null; action: string; entityType: string | null; entityId: string | null; createdAt: string}>;
  },

  async listOrders(
    client: ApiClient,
    query: {status?: string; shopId?: string; limit?: number; offset?: number} = {},
  ): Promise<{orders: AdminOrderRecord[]; pagination: {limit: number; offset: number; total: number}}> {
    const data = await client.get<unknown>('/api/v1/admin/orders', {
      status: query.status,
      shopId: query.shopId,
      limit: query.limit,
      offset: query.offset,
    });
    const result = data as {orders?: unknown[]; pagination?: {limit?: number; offset?: number; total?: number}} | null;
    if (!result || !Array.isArray(result.orders) || !result.pagination) {
      throw new TypeError('Admin orders returned an invalid payload');
    }
    return {
      orders: result.orders as AdminOrderRecord[],
      pagination: {
        limit: result.pagination.limit ?? 50,
        offset: result.pagination.offset ?? 0,
        total: result.pagination.total ?? result.orders.length,
      },
    };
  },

  async getOrder(
    client: ApiClient,
    orderId: string,
  ): Promise<{
    order: AdminOrderRecord;
    files: Array<{id: string; originalFilename: string; pageCount: number | null; copies: number; colorMode: string; pricePaise: number; status: string}>;
    printJobs: Array<{id: string; fileId: string; agentId: string | null; status: string; attempts: number; lastError: string | null}>;
  }> {
    const data = await client.get<unknown>(`/api/v1/admin/orders/${encodeURIComponent(orderId)}`);
    const result = data as {order?: unknown; files?: unknown[]; printJobs?: unknown[]} | null;
    if (!result?.order || !Array.isArray(result.files) || !Array.isArray(result.printJobs)) {
      throw new TypeError('Admin order detail returned an invalid payload');
    }
    return result as {
      order: AdminOrderRecord;
      files: Array<{id: string; originalFilename: string; pageCount: number | null; copies: number; colorMode: string; pricePaise: number; status: string}>;
      printJobs: Array<{id: string; fileId: string; agentId: string | null; status: string; attempts: number; lastError: string | null}>;
    };
  },

  async listShops(
    client: ApiClient,
    query: {limit?: number; offset?: number} = {},
  ): Promise<{shops: AdminShopRecord[]; pagination: {limit: number; offset: number; total: number}}> {
    const data = await client.get<unknown>('/api/v1/admin/shops', {limit: query.limit, offset: query.offset});
    const result = data as {shops?: unknown[]; pagination?: {limit?: number; offset?: number; total?: number}} | null;
    if (!result || !Array.isArray(result.shops) || !result.pagination) {
      throw new TypeError('Admin shops returned an invalid payload');
    }
    return {
      shops: result.shops as AdminShopRecord[],
      pagination: {
        limit: result.pagination.limit ?? 100,
        offset: result.pagination.offset ?? 0,
        total: result.pagination.total ?? result.shops.length,
      },
    };
  },

  async getShop(
    client: ApiClient,
    shopId: string,
  ): Promise<{
    shop: AdminShopRecord;
    summary: {totalOrders: number; paidOrders: number; revenuePaise: number; activeAgents: number; totalAgents: number};
    orders: Array<{id: string; status: string; totalAmountPaise: number; createdAt: string; paidAt: string | null}>;
    agents: Array<{id: string; name: string; isOnline: boolean; lastSeenAt: string | null; printerName: string | null; version: string | null; os: string | null}>;
  }> {
    const data = await client.get<unknown>(`/api/v1/admin/shops/${encodeURIComponent(shopId)}`);
    const result = data as {shop?: unknown; summary?: unknown; orders?: unknown[]; agents?: unknown[]} | null;
    if (!result?.shop || !Array.isArray(result.orders) || !Array.isArray(result.agents)) {
      throw new TypeError('Admin shop detail returned an invalid payload');
    }
    return result as {
      shop: AdminShopRecord;
      summary: {totalOrders: number; paidOrders: number; revenuePaise: number; activeAgents: number; totalAgents: number};
      orders: Array<{id: string; status: string; totalAmountPaise: number; createdAt: string; paidAt: string | null}>;
      agents: Array<{id: string; name: string; isOnline: boolean; lastSeenAt: string | null; printerName: string | null; version: string | null; os: string | null}>;
    };
  },
};
