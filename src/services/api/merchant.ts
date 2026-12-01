/**
 * Merchant API — contract v1 (see API_INTEGRATION_MATRIX.md).
 * Every order transition is validated and authorized by the backend;
 * the merchant app never performs a transition the server rejects.
 */

import {ApiClient} from './client';
import {Order, OrdersPage} from './orders';
import {normalizeOrderStatus} from '../../core/types';

export interface MerchantOrderCounts {
  pending: number | null;
  accepted: number | null;
  processing: number | null;
  ready: number | null;
  completed: number | null;
  rejected: number | null;
  cancelled: number | null;
}

export interface MerchantDashboardSummary {
  date: string;
  counts: MerchantOrderCounts;
  /** Revenue from VERIFIED transactions only (null when unknown). */
  revenueToday: string | null;
  currency: string | null;
  devicesOnline: number | null;
  devicesTotal: number | null;
  shopOpen: boolean | null;
}

export interface MerchantOrderDocument {
  documentId: string;
  fileName: string;
  pageCount: number | null;
  /** Presigned, short-lived download URL (server issued). */
  downloadUrl: string | null;
}

export interface MerchantOrder extends Order {
  documents: MerchantOrderDocument[];
  customerName: string | null;
  customerPhone: string | null;
  instructions: string | null;
}

export interface PricingEntry {
  id: string;
  label: string;
  service: string;
  colorMode: 'bw' | 'color' | null;
  paperSize: string | null;
  sides: 'single' | 'double' | null;
  price: string;
  unit: string;
}

export interface PricingTable {
  currency: string | null;
  entries: PricingEntry[];
}

export interface MerchantAnalytics {
  from: string;
  to: string;
  currency: string | null;
  orderCount: number | null;
  /** Verified revenue only. */
  revenue: string | null;
  avgOrderValue: string | null;
  completedJobs: number | null;
  pendingJobs: number | null;
  rejectedJobs: number | null;
  series: {date: string; orders: number; revenue: string}[];
}

function requireDashboard(value: unknown): MerchantDashboardSummary {
  const summary = value as Partial<MerchantDashboardSummary> | null | undefined;
  if (!summary || !summary.counts) {
    throw new TypeError('Merchant dashboard returned an invalid payload');
  }
  return {
    date: typeof summary.date === 'string' ? summary.date : '',
    counts: summary.counts,
    revenueToday: typeof summary.revenueToday === 'string' ? summary.revenueToday : null,
    currency: typeof summary.currency === 'string' ? summary.currency : null,
    devicesOnline: typeof summary.devicesOnline === 'number' ? summary.devicesOnline : null,
    devicesTotal: typeof summary.devicesTotal === 'number' ? summary.devicesTotal : null,
    shopOpen: typeof summary.shopOpen === 'boolean' ? summary.shopOpen : null,
  };
}

function requireMerchantOrder(value: unknown): MerchantOrder {
  const order = value as Partial<MerchantOrder> | null | undefined;
  if (!order || typeof order.id !== 'string' || typeof order.reference !== 'string') {
    throw new TypeError('Merchant orders endpoint returned an invalid payload');
  }
  return {
    ...order,
    status: normalizeOrderStatus(order.status),
    documents: Array.isArray(order.documents) ? order.documents : [],
    customerName: typeof order.customerName === 'string' ? order.customerName : null,
    customerPhone: typeof order.customerPhone === 'string' ? order.customerPhone : null,
    instructions: typeof order.instructions === 'string' ? order.instructions : null,
  } as MerchantOrder;
}

export type MerchantOrdersPage = OrdersPage<MerchantOrder>;

function requireOrdersPage(value: unknown): MerchantOrdersPage {
  const page = value as Partial<MerchantOrdersPage> | null | undefined;
  if (!page || !Array.isArray(page.items)) {
    throw new TypeError('Merchant orders endpoint returned an invalid page payload');
  }
  return {items: page.items.map(requireMerchantOrder), nextCursor: page.nextCursor ?? null};
}

function requirePricingTable(value: unknown): PricingTable {
  const table = value as Partial<PricingTable> | null | undefined;
  if (!table || !Array.isArray(table.entries)) {
    throw new TypeError('Pricing endpoint returned an invalid payload');
  }
  return {currency: typeof table.currency === 'string' ? table.currency : null, entries: table.entries};
}

function requireAnalytics(value: unknown): MerchantAnalytics {
  const analytics = value as Partial<MerchantAnalytics> | null | undefined;
  if (!analytics || !Array.isArray(analytics.series)) {
    throw new TypeError('Analytics endpoint returned an invalid payload');
  }
  return {
    from: typeof analytics.from === 'string' ? analytics.from : '',
    to: typeof analytics.to === 'string' ? analytics.to : '',
    currency: typeof analytics.currency === 'string' ? analytics.currency : null,
    orderCount: typeof analytics.orderCount === 'number' ? analytics.orderCount : null,
    revenue: typeof analytics.revenue === 'string' ? analytics.revenue : null,
    avgOrderValue: typeof analytics.avgOrderValue === 'string' ? analytics.avgOrderValue : null,
    completedJobs: typeof analytics.completedJobs === 'number' ? analytics.completedJobs : null,
    pendingJobs: typeof analytics.pendingJobs === 'number' ? analytics.pendingJobs : null,
    rejectedJobs: typeof analytics.rejectedJobs === 'number' ? analytics.rejectedJobs : null,
    series: analytics.series,
  };
}

export interface MerchantShopProfilePatch {
  name?: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
  operatingHours?: {day: number; opens: string; closes: string}[];
}

export const merchantApi = {
  async getDashboard(client: ApiClient, date?: string): Promise<MerchantDashboardSummary> {
    const data = await client.get<unknown>('/merchant/dashboard', date ? {date} : undefined);
    return requireDashboard(data);
  },

  async listOrders(
    client: ApiClient,
    query: {status?: string; cursor?: string; limit?: number} = {},
  ): Promise<MerchantOrdersPage> {
    const data = await client.get<unknown>('/merchant/orders', {
      status: query.status === 'all' ? undefined : query.status,
      cursor: query.cursor,
      limit: query.limit,
    });
    return requireOrdersPage(data);
  },

  async getOrder(client: ApiClient, orderId: string): Promise<MerchantOrder> {
    const data = await client.get<unknown>(`/merchant/orders/${encodeURIComponent(orderId)}`);
    return requireMerchantOrder(data);
  },

  async acceptOrder(client: ApiClient, orderId: string): Promise<MerchantOrder> {
    const data = await client.post<unknown>(`/merchant/orders/${encodeURIComponent(orderId)}/accept`);
    return requireMerchantOrder(data);
  },

  async rejectOrder(client: ApiClient, orderId: string, reason: string): Promise<MerchantOrder> {
    const data = await client.post<unknown>(`/merchant/orders/${encodeURIComponent(orderId)}/reject`, {reason});
    return requireMerchantOrder(data);
  },

  /** Server validates every transition (e.g. accepted → processing → ready). */
  async updateOrderStatus(
    client: ApiClient,
    orderId: string,
    status: 'processing' | 'ready' | 'completed',
  ): Promise<MerchantOrder> {
    const data = await client.patch<unknown>(`/merchant/orders/${encodeURIComponent(orderId)}/status`, {status});
    return requireMerchantOrder(data);
  },

  async getShopProfile(client: ApiClient): Promise<unknown> {
    return client.get<unknown>('/merchant/shop');
  },

  async updateShopProfile(client: ApiClient, patch: MerchantShopProfilePatch): Promise<unknown> {
    return client.patch<unknown>('/merchant/shop', patch);
  },

  async getPricingTable(client: ApiClient): Promise<PricingTable> {
    const data = await client.get<unknown>('/merchant/pricing');
    return requirePricingTable(data);
  },

  async updatePricingEntries(
    client: ApiClient,
    updates: {id: string; price: string}[],
  ): Promise<PricingTable> {
    const data = await client.patch<unknown>('/merchant/pricing', {entries: updates});
    return requirePricingTable(data);
  },

  async getAnalytics(client: ApiClient, range: {from: string; to: string}): Promise<MerchantAnalytics> {
    const data = await client.get<unknown>('/merchant/analytics', {from: range.from, to: range.to});
    return requireAnalytics(data);
  },
};
