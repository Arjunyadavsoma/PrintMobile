/**
 * Checkout orchestration: create order (idempotent) → initiate hosted
 * payment → open approval URL externally → poll server-side verification.
 *
 * Framework-free and fully injectable — unit tested in
 * `tests/stores/checkout.test.ts`. The state machine is deliberately
 * explicit about honest states: `pending-verification` is a real state
 * (payment outcome unknown), never conflated with success or failure.
 */
import {create} from 'zustand';
import {AppError, toAppError} from '../core/errors';
import {CreateOrderInput, Order} from '../services/api/orders';
import {PaymentIntent, PaymentMethod, PaymentVerification} from '../services/api/payments';

export type CheckoutPhase =
  | 'idle'
  | 'creating-order'
  | 'initiating-payment'
  | 'awaiting-approval'
  | 'verifying'
  | 'pending-verification'
  | 'succeeded'
  | 'failed';

export interface CheckoutOptions {
  /** Verification poll attempts. Default 20. */
  maxVerificationAttempts?: number;
  /** Delay between polls (ms). Default 3000. */
  verificationIntervalMs?: number;
  /** Grace period before the first poll (payment takes time). Default 4000. */
  initialDelayMs?: number;
}

export interface CheckoutDeps {
  createOrder(input: CreateOrderInput): Promise<Order>;
  initiatePayment(orderId: string, method: PaymentMethod): Promise<PaymentIntent>;
  verifyPayment(paymentId: string): Promise<PaymentVerification>;
  openUrl(url: string): Promise<boolean>;
  delay(ms: number): Promise<void>;
}

export interface CheckoutState {
  phase: CheckoutPhase;
  error: AppError | null;
  order: Order | null;
  paymentId: string | null;
  lastMethod: PaymentMethod | null;
  start(input: CreateOrderInput, method: PaymentMethod, options?: CheckoutOptions): Promise<void>;
  /** Re-verify the current payment (after pending-verification or app resume). */
  checkAgain(options?: CheckoutOptions): Promise<void>;
  /** Retry payment initiation for an existing order (never re-creates it). */
  retryPayment(method: PaymentMethod, options?: CheckoutOptions): Promise<void>;
  reset(): void;
}

/**
 * NOTE (Phase 14.1): the invented `Idempotency-Key` header was removed —
 * the SaaS does not recognize it. Real idempotency comes from order
 * tokens, place-order orderId semantics and payment-submission semantics
 * (see docs/phase-14/01-api-contract-matrix.md). This store is retired in
 * Phase 14.7 when checkout moves to the real /s/[slug] flow.
 */

export function createCheckoutStore(deps: CheckoutDeps) {
  return create<CheckoutState>()((set, get) => {
    const busy = (phase: CheckoutPhase): boolean =>
      phase === 'creating-order' || phase === 'initiating-payment' || phase === 'awaiting-approval' || phase === 'verifying';

    const verifyWithBudget = async (
      paymentId: string,
      options: CheckoutOptions,
    ): Promise<PaymentVerification> => {
      const maxAttempts = options.maxVerificationAttempts ?? 20;
      const interval = options.verificationIntervalMs ?? 3000;
      const initialDelay = options.initialDelayMs ?? 4000;
      await deps.delay(initialDelay);
      let last: PaymentVerification | null = null;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        set({phase: 'verifying'});
        last = await deps.verifyPayment(paymentId);
        if (last.status === 'succeeded' || last.status === 'failed') {
          return last;
        }
        await deps.delay(interval);
      }
      if (!last) {
        throw new AppError('timeout', 'Payment verification did not respond.');
      }
      return last;
    };

    const runPayment = async (order: Order, method: PaymentMethod, options: CheckoutOptions): Promise<void> => {
      set({phase: 'initiating-payment', error: null});
      const intent = await deps.initiatePayment(order.id, method);
      set({phase: 'awaiting-approval', paymentId: intent.paymentId});
      const opened = await deps.openUrl(intent.approvalUrl);
      if (!opened) {
        // The order exists; the user can retry opening the payment.
        set({
          phase: 'failed',
          error: new AppError('api', 'Could not open the payment page. Check your browser or UPI apps and try again.'),
        });
        return;
      }
      const verification = await verifyWithBudget(intent.paymentId, options);
      if (verification.status === 'succeeded') {
        set({phase: 'succeeded', order: verification.order ?? order, error: null});
      } else if (verification.status === 'failed') {
        set({
          phase: 'failed',
          order: verification.order ?? order,
          error: new AppError('api', 'The payment failed or was cancelled. You can retry without re-ordering.'),
        });
      } else {
        // Genuinely unknown — never presented as success or failure.
        set({phase: 'pending-verification', order: verification.order ?? order});
      }
    };

    return {
      phase: 'idle',
      error: null,
      order: null,
      paymentId: null,
      lastMethod: null,

      async start(input, method, options = {}) {
        if (busy(get().phase)) {
          return;
        }
                set({phase: 'creating-order', error: null, order: null, paymentId: null, lastMethod: method});
        let order: Order;
        try {
          order = await deps.createOrder(input);
        } catch (e) {
          set({phase: 'failed', error: toAppError(e)});
          return;
        }
        set({order});
        try {
          await runPayment(order, method, options);
        } catch (e) {
          set({phase: 'failed', error: toAppError(e)});
        }
      },

      async checkAgain(options = {}) {
        const {phase, paymentId} = get();
        if (busy(phase) || paymentId === null) {
          return;
        }
        try {
          const verification = await verifyWithBudget(paymentId, options);
          if (verification.status === 'succeeded') {
            set({phase: 'succeeded', order: verification.order ?? get().order, error: null});
          } else if (verification.status === 'failed') {
            set({
              phase: 'failed',
              order: verification.order ?? get().order,
              error: new AppError('api', 'The payment failed or was cancelled. You can retry without re-ordering.'),
            });
          } else {
            set({phase: 'pending-verification', order: verification.order ?? get().order});
          }
        } catch (e) {
          set({phase: 'failed', error: toAppError(e)});
        }
      },

      async retryPayment(method, options = {}) {
        const {phase, order} = get();
        if (busy(phase) || !order) {
          return;
        }
        set({lastMethod: method, error: null});
        try {
          await runPayment(order, method, options);
        } catch (e) {
          set({phase: 'failed', error: toAppError(e)});
        }
      },

      reset() {
        set({phase: 'idle', error: null, order: null, paymentId: null, lastMethod: null});
      },
    };
  });
}
