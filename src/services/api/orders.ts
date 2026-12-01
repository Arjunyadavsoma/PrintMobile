/**
 * Orders API — contract v1 (see API_INTEGRATION_MATRIX.md).
 * Statuses mirror the brief's lifecycle; unknown server values degrade to
 * 'unknown' and are never displayed as a known state.
 */

import {AppError} from '../../core/errors';
import {normalizeOrderStatus, normalizePaymentStatus, OrderStatus, PaymentStatus, PaperSize, PrintColorMode, PrintSides} from '../../core/types';
import {PageRange} from '../../core/printConfig';
import {ApiClient} from './client';

export interface OrderItem {
  documentId: string;
  fileName: string;
  pageCount: number | null;
  colorMode: PrintColorMode;
  colorRanges: PageRange[];
  bwRanges: PageRange[];
  paperSize: PaperSize;
  sides: PrintSides;
  copies: number;
  orientation: 'portrait' | 'landscape';
}

export interface OrderTimelineEvent {
  status: OrderStatus | 'unknown';
  at: string;
  note?: string | null;
}

export interface Order {
  id: string;
  reference: string;
  shopId: string;
  shopName: string;
  status: OrderStatus | 'unknown';
  paymentStatus: PaymentStatus | 'unknown';
  totalAmount: string | null;
  currency: string | null;
  items: OrderItem[];
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
  estimatedReadyAt?: string | null;
}

export interface CreateOrderItemInput {
  documentId: string;
  colorMode: PrintColorMode;
  colorRanges: PageRange[];
  bwRanges: PageRange[];
  paperSize: PaperSize;
  sides: PrintSides;
  copies: number;
  orientation: 'portrait' | 'landscape';
  pageRange: PageRange | null;
  instructions?: string;
}

export interface CreateOrderInput {
  shopId: string;
  /** Latest quote id when the backend issued one. */
  quoteId: string | null;
  items: CreateOrderItemInput[];
}

export interface ListOrdersQuery {
  status?: OrderStatus;
  cursor?: string;
  limit?: number;
}

export interface OrdersPage<T = Order> {
  items: T[];
  nextCursor: string | null;
}

function requireOrder(value: unknown): Order {
  const order = value as Partial<Order> | null | undefined;
  if (!order || typeof order.id !== 'string' || typeof order.reference !== 'string') {
    throw new TypeError('Orders endpoint returned an invalid order payload');
  }
  return {
    id: order.id,
    reference: order.reference,
    shopId: typeof order.shopId === 'string' ? order.shopId : '',
    shopName: typeof order.shopName === 'string' ? order.shopName : '',
    status: normalizeOrderStatus(order.status),
    paymentStatus: normalizePaymentStatus(order.paymentStatus),
    totalAmount: typeof order.totalAmount === 'string' ? order.totalAmount : null,
    currency: typeof order.currency === 'string' ? order.currency : null,
    items: Array.isArray(order.items) ? order.items : [],
    timeline: Array.isArray(order.timeline) ? order.timeline : [],
    createdAt: typeof order.createdAt === 'string' ? order.createdAt : '',
    updatedAt: typeof order.updatedAt === 'string' ? order.updatedAt : '',
    estimatedReadyAt: typeof order.estimatedReadyAt === 'string' ? order.estimatedReadyAt : null,
  };
}

export const ordersApi = {
  /** Create the order. Must be called with a client-generated idempotency key. */
  async createOrder(
    client: ApiClient,
    input: CreateOrderInput,
    idempotencyKey: string,
  ): Promise<Order> {
    if (input.items.length === 0) {
      throw new AppError('validation', 'An order needs at least one document.');
    }
    const data = await client.post<unknown>('/orders', input, idempotencyKey);
    return requireOrder(data);
  },

  async listOrders(client: ApiClient, query: ListOrdersQuery = {}): Promise<OrdersPage> {
    const data = await client.get<unknown>('/orders', {
      status: query.status,
      cursor: query.cursor,
      limit: query.limit,
    });
    const page = data as Partial<OrdersPage> | null | undefined;
    if (!page || !Array.isArray(page.items)) {
      throw new TypeError('Orders endpoint returned an invalid page payload');
    }
    return {items: page.items.map(requireOrder), nextCursor: page.nextCursor ?? null};
  },

  async getOrder(client: ApiClient, orderId: string): Promise<Order> {
    const data = await client.get<unknown>(`/orders/${encodeURIComponent(orderId)}`);
    return requireOrder(data);
  },

  async cancelOrder(client: ApiClient, orderId: string, reason?: string): Promise<Order> {
    const data = await client.post<unknown>(
      `/orders/${encodeURIComponent(orderId)}/cancel`,
      reason ? {reason} : {},
    );
    return requireOrder(data);
  },
};
