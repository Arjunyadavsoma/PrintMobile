/**
 * Payments API — contract v1 (see API_INTEGRATION_MATRIX.md).
 *
 * The server is the ONLY payment authority (brief §6: "a client callback
 * is not proof of payment"). The client initiates a hosted payment and
 * polls server-side verification; no payment SDK is embedded and no
 * card data ever touches the app.
 */

import {normalizePaymentStatus, PaymentStatus} from '../../core/types';
import {ApiClient} from './client';
import {Order} from './orders';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet';

export interface PaymentIntent {
  paymentId: string;
  /** Hosted approval URL — opened externally (browser / UPI apps). */
  approvalUrl: string;
  expiresAt: string | null;
}

export interface PaymentVerification {
  paymentId: string;
  status: PaymentStatus | 'unknown';
  /** The server's view of the order after verification. */
  order: Order | null;
}

function requirePaymentIntent(value: unknown): PaymentIntent {
  const intent = value as Partial<PaymentIntent> | null | undefined;
  if (!intent || typeof intent.paymentId !== 'string' || typeof intent.approvalUrl !== 'string') {
    throw new TypeError('Payments endpoint returned an invalid intent payload');
  }
  return {
    paymentId: intent.paymentId,
    approvalUrl: intent.approvalUrl,
    expiresAt: typeof intent.expiresAt === 'string' ? intent.expiresAt : null,
  };
}

function requirePaymentVerification(value: unknown): PaymentVerification {
  const verification = value as Partial<PaymentVerification> | null | undefined;
  if (!verification || typeof verification.paymentId !== 'string') {
    throw new TypeError('Payments endpoint returned an invalid verification payload');
  }
  const order = verification.order as Order | null | undefined;
  return {
    paymentId: verification.paymentId,
    status: normalizePaymentStatus(verification.status),
    order: order && typeof order.id === 'string' ? order : null,
  };
}

export const paymentsApi = {
  /** LEGACY (pre-Phase-14 contract). Retired in Phase 14.7 — see saas/ordersApi. */
  async initiatePayment(
    client: ApiClient,
    input: {orderId: string; method: PaymentMethod},
  ): Promise<PaymentIntent> {
    const data = await client.post<unknown>('/payments/initiate', input);
    return requirePaymentIntent(data);
  },

  /** Server-side verification — the only trusted source of payment truth. */
  async verifyPayment(client: ApiClient, paymentId: string): Promise<PaymentVerification> {
    const data = await client.get<unknown>(`/payments/${encodeURIComponent(paymentId)}/verify`);
    return requirePaymentVerification(data);
  },
};
