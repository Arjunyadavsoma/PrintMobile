/**
 * Domain types shared across the application.
 *
 * Status unions mirror the lifecycles described in the product brief and are
 * part of API contract v1 (see docs/android/API_INTEGRATION_MATRIX.md). They
 * MUST be reconciled against the real Printelyx SaaS when its repository is
 * connected. Because the real backend is the authority, every status that
 * arrives from the network passes through a `normalize*` function; unknown
 * server values degrade to `'unknown'` instead of crashing the UI or being
 * silently displayed as if they were a known state.
 */

export type Role = 'consumer' | 'merchant' | 'admin';

export const ORDER_STATUSES = [
  'pending',
  'accepted',
  'processing',
  'ready',
  'completed',
  'rejected',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function normalizeOrderStatus(value: unknown): OrderStatus | 'unknown' {
  return isOrderStatus(value) ? value : 'unknown';
}

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded';

export function normalizePaymentStatus(value: unknown): PaymentStatus | 'unknown' {
  return value === 'pending' || value === 'succeeded' || value === 'failed' || value === 'refunded'
    ? value
    : 'unknown';
}

/** Color configuration for a print job; `mixed` means per-range B&W/color selection. */
export type PrintColorMode = 'bw' | 'color' | 'mixed';

export const PRINT_COLOR_MODES: readonly PrintColorMode[] = ['bw', 'color', 'mixed'];

export type PaperSize = 'a4' | 'a3' | 'letter' | 'legal';

export const PAPER_SIZES: readonly PaperSize[] = ['a4', 'a3', 'letter', 'legal'];

export type PrintSides = 'single' | 'double';

export type DocumentStatus = 'uploaded' | 'processing' | 'ready' | 'failed';

export function normalizeDocumentStatus(value: unknown): DocumentStatus | 'unknown' {
  return value === 'uploaded' || value === 'processing' || value === 'ready' || value === 'failed'
    ? value
    : 'unknown';
}
