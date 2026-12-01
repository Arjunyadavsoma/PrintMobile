/**
 * LEGACY TYPE SHIM (Phase 14.5): the real order contract lives in
 * `saas/ordersApi.ts`. The legacy merchant/devices/admin modules and their
 * screens still reference this legacy Order shape; they are rewired to the
 * real `/api/v1/shops/me/*` contracts in Phases 14.9–14.11, after which this
 * shim is deleted. Types only — no runtime calls here anymore.
 */
import {OrderStatus, PaymentStatus, PaperSize, PrintColorMode, PrintSides} from '../../core/types';
import {PageRange} from '../../core/printConfig';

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
}

export interface OrdersPage<T = Order> {
  items: T[];
  nextCursor: string | null;
}
