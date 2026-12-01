/**
 * Admin API — contract v1 (see API_INTEGRATION_MATRIX.md).
 *
 * All endpoints require an admin-authorized session; the backend enforces
 * authorization (client-side role checks are never authorization).
 * The Android admin surface is monitoring-first: read endpoints are
 * implemented, and shop verification/suspension actions are supported
 * with confirmation dialogs. No platform secrets ever ship client-side.
 */

import {ApiClient} from './client';
import {normalizeOrderStatus, normalizePaymentStatus} from '../../core/types';

export interface AdminOverview {
  totalCustomers: number | null;
  totalMerchants: number | null;
  totalOrders: number | null;
  verifiedPayments: number | null;
  pendingDisputes: number | null;
  systemHealth: 'healthy' | 'degraded' | 'unknown';
  notes: string | null;
}

export interface AdminShop {
  id: string;
  name: string;
  verified: boolean;
  suspended: boolean;
  city: string | null;
  orderCount: number | null;
  createdAt: string | null;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'consumer' | 'merchant' | 'admin' | 'unknown';
  accountStatus: 'active' | 'suspended' | 'unknown';
  createdAt: string | null;
}

export interface AdminOrderRecord {
  id: string;
  reference: string;
  shopName: string;
  customerName: string | null;
  status: 'unknown' | ReturnType<typeof normalizeOrderStatus>;
  paymentStatus: 'unknown' | ReturnType<typeof normalizePaymentStatus>;
  totalAmount: string | null;
  currency: string | null;
  createdAt: string | null;
}

export interface AdminPaymentRecord {
  id: string;
  orderReference: string | null;
  amount: string | null;
  currency: string | null;
  status: 'unknown' | ReturnType<typeof normalizePaymentStatus>;
  method: string | null;
  createdAt: string | null;
  refundStatus: string | null;
}

function requireOverview(value: unknown): AdminOverview {
  const overview = value as Partial<AdminOverview> | null | undefined;
  if (!overview) {
    throw new TypeError('Admin overview endpoint returned an invalid payload');
  }
  return {
    totalCustomers: typeof overview.totalCustomers === 'number' ? overview.totalCustomers : null,
    totalMerchants: typeof overview.totalMerchants === 'number' ? overview.totalMerchants : null,
    totalOrders: typeof overview.totalOrders === 'number' ? overview.totalOrders : null,
    verifiedPayments: typeof overview.verifiedPayments === 'number' ? overview.verifiedPayments : null,
    pendingDisputes: typeof overview.pendingDisputes === 'number' ? overview.pendingDisputes : null,
    systemHealth: overview.systemHealth === 'healthy' || overview.systemHealth === 'degraded' ? overview.systemHealth : 'unknown',
    notes: typeof overview.notes === 'string' ? overview.notes : null,
  };
}

function requireArray(value: unknown, what: string): unknown[] {
  const page = value as Partial<{items: unknown[]}> | null | undefined;
  const items = Array.isArray(page) ? page : page?.items;
  if (!items || !Array.isArray(items)) {
    throw new TypeError(`Admin ${what} endpoint returned an invalid payload`);
  }
  return items;
}

export const adminApi = {
  async getOverview(client: ApiClient): Promise<AdminOverview> {
    const data = await client.get<unknown>('/admin/overview');
    return requireOverview(data);
  },

  async listShops(client: ApiClient, query: {search?: string; status?: 'all' | 'verified' | 'unverified' | 'suspended'} = {}): Promise<AdminShop[]> {
    const data = await client.get<unknown>('/admin/shops', {
      search: query.search,
      status: query.status === 'all' ? undefined : query.status,
    });
    return requireArray(data, 'shops').map((item): AdminShop => {
      const shop = item as Partial<AdminShop>;
      return {
        id: typeof shop.id === 'string' ? shop.id : '',
        name: typeof shop.name === 'string' ? shop.name : '',
        verified: shop.verified === true,
        suspended: shop.suspended === true,
        city: typeof shop.city === 'string' ? shop.city : null,
        orderCount: typeof shop.orderCount === 'number' ? shop.orderCount : null,
        createdAt: typeof shop.createdAt === 'string' ? shop.createdAt : null,
      };
    });
  },

  async setShopVerification(client: ApiClient, shopId: string, verified: boolean): Promise<void> {
    await client.patch<unknown>(`/admin/shops/${encodeURIComponent(shopId)}/verification`, {verified});
  },

  async setShopSuspension(client: ApiClient, shopId: string, suspended: boolean): Promise<void> {
    await client.patch<unknown>(`/admin/shops/${encodeURIComponent(shopId)}/suspension`, {suspended});
  },

  async listUsers(client: ApiClient, query: {search?: string; role?: string} = {}): Promise<AdminUser[]> {
    const data = await client.get<unknown>('/admin/users', {search: query.search, role: query.role});
    return requireArray(data, 'users').map((item): AdminUser => {
      const user = item as Partial<AdminUser>;
      return {
        id: typeof user.id === 'string' ? user.id : '',
        name: typeof user.name === 'string' ? user.name : '',
        email: typeof user.email === 'string' ? user.email : '',
        role: (['consumer', 'merchant', 'admin'].includes(user.role as string)
          ? user.role
          : 'unknown') as AdminUser['role'],
        accountStatus:
          user.accountStatus === 'active' || user.accountStatus === 'suspended' ? user.accountStatus : 'unknown',
        createdAt: typeof user.createdAt === 'string' ? user.createdAt : null,
      };
    });
  },

  async listOrders(client: ApiClient, query: {search?: string} = {}): Promise<AdminOrderRecord[]> {
    const data = await client.get<unknown>('/admin/orders', {search: query.search});
    return requireArray(data, 'orders').map((item): AdminOrderRecord => {
      const order = item as Partial<AdminOrderRecord>;
      return {
        id: typeof order.id === 'string' ? order.id : '',
        reference: typeof order.reference === 'string' ? order.reference : '',
        shopName: typeof order.shopName === 'string' ? order.shopName : '',
        customerName: typeof order.customerName === 'string' ? order.customerName : null,
        status: normalizeOrderStatus(order.status),
        paymentStatus: normalizePaymentStatus(order.paymentStatus),
        totalAmount: typeof order.totalAmount === 'string' ? order.totalAmount : null,
        currency: typeof order.currency === 'string' ? order.currency : null,
        createdAt: typeof order.createdAt === 'string' ? order.createdAt : null,
      };
    });
  },

  async listPayments(client: ApiClient, query: {search?: string} = {}): Promise<AdminPaymentRecord[]> {
    const data = await client.get<unknown>('/admin/payments', {search: query.search});
    return requireArray(data, 'payments').map((item): AdminPaymentRecord => {
      const payment = item as Partial<AdminPaymentRecord>;
      return {
        id: typeof payment.id === 'string' ? payment.id : '',
        orderReference: typeof payment.orderReference === 'string' ? payment.orderReference : null,
        amount: typeof payment.amount === 'string' ? payment.amount : null,
        currency: typeof payment.currency === 'string' ? payment.currency : null,
        status: normalizePaymentStatus(payment.status),
        method: typeof payment.method === 'string' ? payment.method : null,
        createdAt: typeof payment.createdAt === 'string' ? payment.createdAt : null,
        refundStatus: typeof payment.refundStatus === 'string' ? payment.refundStatus : null,
      };
    });
  },
};
