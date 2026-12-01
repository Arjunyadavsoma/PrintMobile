/**
 * Semantic status mapping — pure logic, unit tested.
 *
 * Maps domain statuses (orders, payments, documents, devices) to semantic
 * tones the design system understands. Keeping this pure means every badge,
 * card and timeline renders the same status with the same tone everywhere.
 */

import {OrderStatus, PaymentStatus, DocumentStatus} from '../core/types';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'brand';

export function orderStatusTone(status: OrderStatus | 'unknown'): Tone {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'accepted':
      return 'info';
    case 'processing':
      return 'info';
    case 'ready':
      return 'success';
    case 'completed':
      return 'success';
    case 'rejected':
      return 'danger';
    case 'cancelled':
      return 'neutral';
    default:
      return 'neutral';
  }
}

export function paymentStatusTone(status: PaymentStatus | 'unknown'): Tone {
  switch (status) {
    case 'pending':
      return 'warning';
    case 'succeeded':
      return 'success';
    case 'failed':
      return 'danger';
    case 'refunded':
      return 'info';
    default:
      return 'neutral';
  }
}

export function documentStatusTone(status: DocumentStatus | 'unknown'): Tone {
  switch (status) {
    case 'uploaded':
      return 'info';
    case 'processing':
      return 'warning';
    case 'ready':
      return 'success';
    case 'failed':
      return 'danger';
    default:
      return 'neutral';
  }
}

/** Merchant order-queue tabs in processing order. */
export const ORDER_QUEUE_TABS: readonly (OrderStatus | 'all')[] = [
  'all',
  'pending',
  'accepted',
  'processing',
  'ready',
  'completed',
  'rejected',
  'cancelled',
];
