/**
 * Canonical Printelyx SaaS domain types — verified against SaaS source in
 * Phase 14.1 (see docs/phase-14/01-api-contract-matrix.md).
 *
 * Source: printshop-saas packages/core/src/domain/enums.ts,
 * src/lib/orders/state-machine.ts,
 * src/lib/payments/payment-state-machine.ts, prisma/schema.prisma.
 */

/** User identity space (merchants/admins). Customer JWTs are separate. */
export type UserRole = 'owner' | 'operator' | 'staff' | 'admin' | 'customer';

/**
 * Order statuses — the SaaS extended state machine
 * (src/lib/orders/state-machine.ts). The client tolerates every value and
 * never invents one.
 */
export type OrderStatus =
  | 'draft'
  | 'awaiting_payment'
  | 'payment_submitted'
  | 'paid'
  | 'queued'
  | 'printing'
  | 'partially_printed'
  | 'ready'
  | 'collected'
  | 'paid_on_pickup'
  | 'cancelled'
  | 'failed'
  | 'expired';

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'draft',
  'awaiting_payment',
  'payment_submitted',
  'paid',
  'queued',
  'printing',
  'partially_printed',
  'ready',
  'collected',
  'paid_on_pickup',
  'cancelled',
  'failed',
  'expired',
];

export function normalizeOrderStatus(value: unknown): OrderStatus | 'unknown' {
  return typeof value === 'string' && (ORDER_STATUSES as readonly string[]).includes(value)
    ? (value as OrderStatus)
    : 'unknown';
}

/** Manual UPI/counter payment row statuses (payment-state-machine.ts). */
export type ManualPaymentStatus = 'PENDING' | 'SUBMITTED' | 'CONFIRMED' | 'REJECTED' | 'REFUNDED_NOTE';

/** Gateway PaymentAttempt statuses (prisma PaymentAttempt.status). */
export type PaymentAttemptStatus = 'created' | 'pending' | 'paid' | 'failed' | 'expired';

/** PrintFile lifecycle values as surfaced by upload + file endpoints. */
export type PrintFileStatus =
  | 'uploaded'
  | 'converting'
  | 'ready'
  | 'failed'
  | 'pending'
  | 'needs_review'
  | 'queued'
  | 'printing'
  | 'completed';

export type PageCountSource =
  | 'auto_extracted'
  | 'customer_declared'
  | 'shopkeeper_confirmed'
  | 'placeholder';

/** PrintJob/task statuses — all twelve accepted by the jobs list filter. */
export type PrintJobStatus =
  | 'queued'
  | 'assigned'
  | 'dispatched'
  | 'received'
  | 'printing'
  | 'spooled'
  | 'printed'
  | 'completed'
  | 'uncertain'
  | 'failed'
  | 'cancelled'
  | 'needs_review';

export const PRINT_JOB_STATUSES: readonly PrintJobStatus[] = [
  'queued',
  'assigned',
  'dispatched',
  'received',
  'printing',
  'spooled',
  'printed',
  'completed',
  'uncertain',
  'failed',
  'cancelled',
  'needs_review',
];

/** Device health derived server-side (lib/queue/device-health.ts; 90 s rule). */
export type DeviceHealth = 'online' | 'stale' | 'offline' | 'disabled';

/** DeviceCommand types (POST /api/v1/shops/me/devices/:id/commands). */
export type DeviceCommandType =
  | 'refresh_printers'
  | 'pause'
  | 'resume'
  | 'cancel_job'
  | 'retry_job'
  | 'test_print'
  | 'diagnostics';

/** DeviceCommand statuses. */
export type DeviceCommandStatus =
  | 'requested'
  | 'delivered'
  | 'accepted'
  | 'executing'
  | 'succeeded'
  | 'failed'
  | 'outcome_unknown'
  | 'rejected'
  | 'expired'
  | 'cancelled';

/**
 * Format an integer paise amount as INR the way the SaaS does
 * (`formatINRFromPaise` → "₹1,234.56", en-IN grouping).
 * Pure — unit tested.
 */
export function formatPaiseAsINR(paise: number | null | undefined): string {
  if (typeof paise !== 'number' || !Number.isFinite(paise)) {
    return '—';
  }
  const rupees = paise / 100;
  const hasFraction = Math.round(paise) % 100 !== 0;
  return `₹${rupees.toLocaleString('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}
