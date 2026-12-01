/**
 * SaaS merchant (shopkeeper) API — REAL contract (Phase 14.1).
 * Source: printshop-saas src/app/api/v1/shops/me/**,
 * src/lib/repositories/order.repository.ts (toDomain Order shape).
 * Auth: user JWT (owner/staff roles); "me" resolves from the JWT subject.
 */

import {ApiClient} from '../client';
import {OrderStatus, PrintFileStatus, PrintJobStatus} from './types';

export interface MerchantOrder {
  id: string;
  shopId: string;
  customerToken: string;
  status: OrderStatus;
  totalAmountPaise: number;
  currency: string;
  paymentProvider: string | null;
  paymentTxnId: string | null;
  paymentUtr: string | null;
  paidAt: string | null;
  customerPhone: string | null;
  customerName: string | null;
  notes: string | null;
  placedAt: string | null;
  tokenNumber: string | null;
  orderNumber: string | null;
  pickupCode: string | null;
  subtotalPaise: number;
  addonsPaise: number;
  urgent: boolean;
  readyAt: string | null;
  collectedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MerchantOrderFile {
  id: string;
  filename: string;
  status: PrintFileStatus;
  pageCount: number | null;
  copies: number;
  colorMode: string;
  duplex: boolean;
  paperSize: string;
  pageRange: string | null;
  pricePaise: number;
}

export interface MerchantJob {
  jobId: string;
  fileId: string;
  fileName: string | null;
  status: PrintJobStatus;
  attempts: number;
  lastError: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  queuedAt: string | null;
  deviceId: string | null;
  deviceName: string | null;
  devicePrinterName: string | null;
}

export interface MerchantAnalytics {
  revenue: {totalPaise: number; formatted: string};
  orderCount: {total: number; paid: number};
  byStatus: Partial<Record<OrderStatus, number>>;
  popular: {color: number; bw: number; duplex: number; simplex: number; a4: number; a3: number; other: number};
  peakHourUtc: number | null;
  hours: number[];
}

export interface MerchantShopProfile {
  id: string;
  name: string;
  slug: string;
  upiId: string;
  paymentProvider: string;
  pricingConfig: unknown;
  address: string;
  phone: string;
  timezone: string;
  isActive: boolean;
  acceptingOrders: boolean;
  subscriptionTier: string;
  description: string | null;
  businessHours: string | null;
  logoUrl: string | null;
  servicesJson: string | null;
  paymentPhone: string | null;
  paymentInstructions: string | null;
  cashOnPickup: boolean;
  fullAddress: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
}

/** Per-shop pricing rates (paise-per-page integers) — the SaaS ShopPricingConfigSchema (PATCH /shops/me). */
export interface ShopPricingConfig {
  bw_a4_per_page: number;
  color_a4_per_page: number;
  bw_a3_per_page: number;
  color_a3_per_page: number;
  bw_letter_per_page: number;
  color_letter_per_page: number;
  bw_legal_per_page: number;
  color_legal_per_page: number;
  /** Percent discount for double-sided printing (0-100). */
  duplex_discount: number;
  bulk_threshold: number;
  bulk_discount_pct: number;
  /** Minimum order value in paise. */
  min_order_value: number;
}

export interface MerchantShopPatch {
  name?: string;
  /** Pricing rates — REQUIRED for checkout-side file pricing (the SaaS
   *  priceFileFromRecord validates this config before pricing any file). */
  pricingConfig?: ShopPricingConfig;
  upiId?: string;
  address?: string;
  phone?: string;
  description?: string | null;
  businessHours?: string | null;
  servicesJson?: string | null;
  paymentPhone?: string;
  paymentInstructions?: string | null;
  cashOnPickup?: boolean;
  isActive?: boolean;
  acceptingOrders?: boolean;
  fullAddress?: string;
  city?: string | null;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
}

function requireOrder(value: unknown): MerchantOrder {
  const order = value as Partial<MerchantOrder> | null | undefined;
  if (!order || typeof order.id !== 'string' || typeof order.totalAmountPaise !== 'number') {
    throw new TypeError('Merchant orders endpoint returned an invalid payload');
  }
  return order as MerchantOrder;
}

export const merchantApi = {
  async listOrders(
    client: ApiClient,
    query: {status?: string; limit?: number; offset?: number} = {},
  ): Promise<{orders: MerchantOrder[]; total: number}> {
    const data = await client.get<unknown>('/api/v1/shops/me/orders', {
      status: query.status,
      limit: query.limit,
      offset: query.offset,
    });
    const orders = Array.isArray(data) ? data : (data as {orders?: unknown[]}).orders;
    if (!orders || !Array.isArray(orders)) {
      throw new TypeError('Merchant orders returned an invalid payload');
    }
    const meta = (data as {meta?: {pagination?: {total?: number}}}).meta;
    return {orders: orders.map(requireOrder), total: meta?.pagination?.total ?? orders.length};
  },

  async getOrder(client: ApiClient, orderId: string): Promise<MerchantOrder & {files: MerchantOrderFile[]}> {
    const data = await client.get<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}`);
    const order = requireOrder(data);
    return {...order, files: (order as {files?: MerchantOrderFile[]}).files ?? []};
  },

  async startOrder(client: ApiClient, orderId: string): Promise<{orderId: string; status: string; dispatched: Array<{jobId: string; fileId: string; created: boolean}>}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/start`);
    const result = data as {orderId?: string; status?: string; dispatched?: unknown} | null;
    if (!result || typeof result.orderId !== 'string') {
      throw new TypeError('Start order returned an invalid payload');
    }
    return result as {orderId: string; status: string; dispatched: Array<{jobId: string; fileId: string; created: boolean}>};
  },

  async markReady(client: ApiClient, orderId: string): Promise<{orderId: string; status: string}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/ready`);
    return data as {orderId: string; status: string};
  },

  async completeOrder(client: ApiClient, orderId: string): Promise<{orderId: string; status: string; filesDeleted: number}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/complete`);
    return data as {orderId: string; status: string; filesDeleted: number};
  },

  /** Owner-only. */
  async cancelOrder(client: ApiClient, orderId: string, reason?: string): Promise<{orderId: string; status: string}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/cancel`, reason ? {reason} : {});
    return data as {orderId: string; status: string};
  },

  /** Owner-only manual verification of an UPI/counter payment. */
  async verifyPayment(
    client: ApiClient,
    orderId: string,
    input: {action: 'verify' | 'reject'; txnReference?: string; note?: string},
  ): Promise<MerchantOrder> {
    const data = await client.post<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/verify-payment`, input);
    return requireOrder(data);
  },

  /** Confirm/reject a submitted Payment row (owner/staff/any user JWT). */
  async confirmPayment(
    client: ApiClient,
    orderId: string,
    input: {action: 'confirm' | 'reject'; method?: 'upi' | 'counter_cash' | 'counter_upi'; reason?: string},
  ): Promise<{status: string; tasksCreated: number}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/confirm-payment`, input);
    const result = data as {status?: string; tasksCreated?: number} | null;
    if (!result || typeof result.status !== 'string') {
      throw new TypeError('Confirm payment returned an invalid payload');
    }
    return result as {status: string; tasksCreated: number};
  },

  async refund(
    client: ApiClient,
    orderId: string,
    input: {amountPaise: number; reason: string},
  ): Promise<{refundId: string; status: string; amountPaise: number; message: string}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/refund`, input);
    const result = data as {refundId?: string; status?: string; amountPaise?: number; message?: string} | null;
    if (!result || typeof result.refundId !== 'string') {
      throw new TypeError('Refund returned an invalid payload');
    }
    return result as {refundId: string; status: string; amountPaise: number; message: string};
  },

  async orderActivity(
    client: ApiClient,
    orderId: string,
  ): Promise<Array<{id: string; action: string; userId: string | null; entityType: string | null; entityId: string | null; createdAt: string}>> {
    const data = await client.get<unknown>(`/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/activity`);
    const entries = (data as {entries?: unknown[]} | null)?.entries;
    if (!entries || !Array.isArray(entries)) {
      throw new TypeError('Order activity returned an invalid payload');
    }
    return entries as Array<{id: string; action: string; userId: string | null; entityType: string | null; entityId: string | null; createdAt: string}>;
  },

  async getShopProfile(client: ApiClient): Promise<MerchantShopProfile> {
    const data = await client.get<unknown>('/api/v1/shops/me');
    const shop = data as Partial<MerchantShopProfile> | null;
    if (!shop || typeof shop.id !== 'string') {
      throw new TypeError('Shop profile returned an invalid payload');
    }
    return shop as MerchantShopProfile;
  },

  async updateShopProfile(client: ApiClient, patch: MerchantShopPatch): Promise<MerchantShopProfile> {
    const data = await client.patch<unknown>('/api/v1/shops/me', patch);
    const shop = data as Partial<MerchantShopProfile> | null;
    if (!shop || typeof shop.id !== 'string') {
      throw new TypeError('Shop profile update returned an invalid payload');
    }
    return shop as MerchantShopProfile;
  },

  async getAnalytics(client: ApiClient): Promise<MerchantAnalytics> {
    const data = await client.get<unknown>('/api/v1/shops/me/analytics');
    const analytics = data as Partial<MerchantAnalytics> | null;
    if (!analytics || !analytics.revenue || !analytics.orderCount) {
      throw new TypeError('Analytics returned an invalid payload');
    }
    return analytics as MerchantAnalytics;
  },

  async listJobs(client: ApiClient, status?: string): Promise<{jobs: MerchantJob[]; count: number}> {
    const data = await client.get<unknown>('/api/v1/shops/me/jobs', {status});
    const result = data as {jobs?: unknown[]; count?: number} | null;
    if (!result || !Array.isArray(result.jobs)) {
      throw new TypeError('Jobs endpoint returned an invalid payload');
    }
    return {jobs: result.jobs as MerchantJob[], count: result.count ?? result.jobs.length};
  },

  /** Resolve an uncertain/needs_review job (operator decision). */
  async resolveJob(
    client: ApiClient,
    jobId: string,
    input: {outcome: 'completed' | 'failed'; note?: string},
  ): Promise<{jobId: string; status: string; resolvedAt: string; message: string}> {
    const data = await client.post<unknown>(`/api/v1/shops/me/jobs/${encodeURIComponent(jobId)}/resolve`, input);
    const result = data as {jobId?: string; status?: string; resolvedAt?: string; message?: string} | null;
    if (!result || typeof result.jobId !== 'string' || typeof result.status !== 'string') {
      throw new TypeError('Job resolve returned an invalid payload');
    }
    return result as {jobId: string; status: string; resolvedAt: string; message: string};
  },

  /** Gateway webhook outcomes for this shop (tenant-scoped). */
  async listPaymentEvents(
    client: ApiClient,
    query: {limit?: number; offset?: number} = {},
  ): Promise<
    Array<{
      id: string;
      eventType: string;
      provider: string;
      merchantOrderId: string | null;
      providerTransactionId: string | null;
      processingStatus: string;
      signatureValid: boolean;
      receivedAt: string;
      processedAt: string | null;
      errorMessage: string | null;
      amountPaise: number | null;
      currency: string | null;
      orderNumber: string | null;
    }>
  > {
    const data = await client.get<unknown>('/api/v1/shops/me/payment-events', {limit: query.limit, offset: query.offset});
    const rows = Array.isArray(data) ? data : (data as {items?: unknown[]}).items;
    if (!rows || !Array.isArray(rows)) {
      throw new TypeError('Payment events returned an invalid payload');
    }
    return rows.map(row => {
      const event = row as Record<string, unknown>;
      return {
        id: typeof event.id === 'string' ? event.id : '',
        eventType: typeof event.eventType === 'string' ? event.eventType : '',
        provider: typeof event.provider === 'string' ? event.provider : '',
        merchantOrderId: typeof event.merchantOrderId === 'string' ? event.merchantOrderId : null,
        providerTransactionId: typeof event.providerTransactionId === 'string' ? event.providerTransactionId : null,
        processingStatus: typeof event.processingStatus === 'string' ? event.processingStatus : '',
        signatureValid: event.signatureValid === true,
        receivedAt: typeof event.receivedAt === 'string' ? event.receivedAt : '',
        processedAt: typeof event.processedAt === 'string' ? event.processedAt : null,
        errorMessage: typeof event.errorMessage === 'string' ? event.errorMessage : null,
        amountPaise: typeof event.amountPaise === 'number' ? event.amountPaise : null,
        currency: typeof event.currency === 'string' ? event.currency : null,
        orderNumber: typeof event.orderNumber === 'string' ? event.orderNumber : null,
      };
    });
  },

  /** Confirm a file page count (sets source shopkeeper_confirmed + reprices). */
  async confirmPageCount(
    client: ApiClient,
    orderId: string,
    fileId: string,
    pageCount: number,
  ): Promise<{file: {id: string; pageCount: number; pricePaise: number; status: string}; orderTotalPaise: number}> {
    const data = await client.post<unknown>(
      `/api/v1/shops/me/orders/${encodeURIComponent(orderId)}/files/${encodeURIComponent(fileId)}/page-count`,
      {pageCount},
    );
    const result = data as {file?: {id?: string; pageCount?: number; pricePaise?: number; status?: string}; orderTotalPaise?: number} | null;
    if (!result?.file || typeof result.file.id !== 'string' || typeof result.orderTotalPaise !== 'number') {
      throw new TypeError('Page count confirmation returned an invalid payload');
    }
    return result as {file: {id: string; pageCount: number; pricePaise: number; status: string}; orderTotalPaise: number};
  },
};
