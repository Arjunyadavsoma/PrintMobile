/**
 * SaaS consumer order flow — REAL contract (Phase 14.1).
 * Source: printshop-saas src/app/api/v1/s/[slug]/**, src/app/api/v1/orders/**,
 * src/app/api/v1/o/[token]/**, src/lib/orders/order-flow.ts,
 * src/lib/pipeline/upload-sessions.ts.
 *
 * The consumer flow is GUEST-first: an upload init (optionally) creates a
 * DRAFT order and returns the 128-bit hex order token that authorizes every
 * subsequent per-order call (X-Order-Token header). Signed-in customer
 * history needs a customer JWT minted from Clerk on the web — not available
 * in Android (documented blocker B-1).
 */

import {ApiClient} from '../client';
import {OrderStatus, PrintFileStatus, ManualPaymentStatus} from './types';

/** Upload session constants (verified against src/lib/pipeline/upload-sessions.ts). */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_ORDER_BYTES = 200 * 1024 * 1024;
export const CHUNK_SIZE = 2 * 1024 * 1024;

export interface UploadInitInput {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  orderId?: string;
  orderToken?: string;
}

export interface UploadInitResult {
  orderId: string;
  orderToken: string;
  fileId: string;
  uploadId: string;
  chunkSize: number;
  status: string;
}

export interface ChunkReceipt {
  receivedBytes: number;
  chunkIndex: number;
  duplicated: boolean;
  maxBytes: number;
}

export interface UploadSessionStatus {
  uploadId: string;
  receivedBytes: number;
  totalBytes: number;
  missingChunks: number[];
  complete: boolean;
  status: 'active' | 'expired' | 'completed';
}

export interface CompleteUploadResult {
  fileId: string;
  status: PrintFileStatus;
  failReason?: string | null;
}

export interface PrintSpecInput {
  pageRangeText?: string;
  copies: number;
  sides: 'SINGLE' | 'DOUBLE';
  pagesPerSheet: 1 | 2 | 4 | 6 | 9;
  paperSize: string;
  paperType?: string;
  collate?: boolean;
  colorPages?: number[];
  skipPages?: number[];
}

export interface SpecResult {
  fileId: string;
  pageModes: Array<{page: number; mode: 'color' | 'bw' | 'skip'}>;
}

export interface QuotePriceLine {
  paperSize: string;
  colorMode: 'BW' | 'COLOR';
  sides: 'SINGLE' | 'DOUBLE';
  paperType: string;
  pages: number;
  copies: number;
  perPagePaise: number | null;
  linePaise: number | null;
  ruleMissing?: boolean;
}

export interface Quote {
  lines: QuotePriceLine[];
  subtotalPaise: number | null;
  addonsPaise: number;
  addonsDetail: Array<{label: string; unit: string; quantity: number; unitPaise: number; linePaise: number}>;
  urgentPaise: number;
  totalPaise: number | null;
  ruleMissing: boolean;
  warnings: string[];
  minOrderAdjPaise: number;
  minOrderValuePaise: number | null;
}

export interface PlaceOrderInput {
  orderId: string;
  orderToken: string;
  addonIds?: string[];
  urgent?: boolean;
  customerName?: string | null;
  customerPhone?: string | null;
  note?: string | null;
  clientTotalPaise?: number | null;
}

export interface PlaceOrderResult {
  orderId: string;
  token: string;
  pickupCode: string;
  orderNumber: string;
  totalPaise: number;
  pricesChanged: boolean;
}

export interface CheckoutResult {
  orderId: string;
  merchantOrderId: string;
  amountPaise: number;
  currency: string;
  provider: string;
  checkoutUrl: string | null;
  /** UPI intent deep link (`upi://pay?...`) — what Android opens. */
  upiUri: string | null;
  qrPayload: string | null;
  gatewayOrderId: string | null;
  publishableKey: string | null;
  expiresAt: string;
}

export interface PaymentSubmitInput {
  method: 'upi' | 'counter_cash' | 'counter_upi';
  /** 12-digit UTR/reference — required for method 'upi'. */
  utr?: string;
  declaredAmountPaise: number;
}

export interface PaymentSubmitResult {
  paymentId: string;
  status: 'SUBMITTED' | 'PENDING';
}

export interface TrackedOrderFile {
  id: string;
  name: string;
  status: PrintFileStatus;
  pageCount: number | null;
  colorSuggestion: string | null;
  copies: number;
  colorMode: string;
  pageRange: string | null;
  paperSize: string;
  duplex: boolean;
  pricePaise: number;
}

export interface TrackedOrder {
  id: string;
  orderNumber: string | null;
  status: OrderStatus;
  totalPaise: number;
  subtotalPaise: number;
  pickupCode: string | null;
  urgent: boolean;
  placedAt: string | null;
  paidAt: string | null;
  readyAt: string | null;
  cancelReason: string | null;
  shop: {name: string; address: string; phone: string; latitude: number | null; longitude: number | null} | null;
  payment: {method: string; status: ManualPaymentStatus; utr: string | null; rejectReason: string | null} | null;
  files: TrackedOrderFile[];
  events: Array<{type: string; actorType: string; at: string; data?: unknown}>;
}

export const ordersApi = {
  async initUpload(client: ApiClient, slug: string, input: UploadInitInput): Promise<UploadInitResult> {
    const data = await client.post<unknown>(`/api/v1/s/${encodeURIComponent(slug)}/uploads/init`, input);
    const result = data as Partial<UploadInitResult> | null;
    if (!result || typeof result.orderId !== 'string' || typeof result.fileId !== 'string' || typeof result.uploadId !== 'string') {
      throw new TypeError('Upload init returned an invalid payload');
    }
    return result as UploadInitResult;
  },

  /** Chunk transport (raw bytes + sha256) is RN-side — see services/uploads. */
  async uploadSessionStatus(client: ApiClient, slug: string, uploadId: string): Promise<UploadSessionStatus> {
    const data = await client.get<unknown>(`/api/v1/s/${encodeURIComponent(slug)}/uploads/status`, {uploadId});
    const result = data as Partial<UploadSessionStatus> | null;
    if (!result || typeof result.uploadId !== 'string') {
      throw new TypeError('Upload status returned an invalid payload');
    }
    return result as UploadSessionStatus;
  },

  async completeUpload(
    client: ApiClient,
    slug: string,
    input: {uploadId: string; wait?: boolean},
  ): Promise<CompleteUploadResult> {
    const data = await client.post<unknown>(`/api/v1/s/${encodeURIComponent(slug)}/uploads/complete`, input);
    const result = data as Partial<CompleteUploadResult> | null;
    if (!result || typeof result.fileId !== 'string' || typeof result.status !== 'string') {
      throw new TypeError('Upload complete returned an invalid payload');
    }
    // Phase 15.5 live fix: the SaaS complete route responds with UPPER-case
    // statuses ('READY' | 'FAILED' — src/lib/pipeline/process.ts), while the
    // app vocabulary and every other file surface (tracking, draft) are
    // lower-case. Normalize at the API boundary so `=== 'failed'` guards
    // like the chunk uploader's actually detect server-side failures.
    return {...result, status: result.status.toLowerCase()} as CompleteUploadResult;
  },

  async cancelUploadSession(client: ApiClient, slug: string, uploadId: string): Promise<void> {
    await client.request<unknown>({method: 'DELETE', path: `/api/v1/s/${encodeURIComponent(slug)}/uploads/chunk`, query: {uploadId}});
  },

  async putSpecs(
    client: ApiClient,
    slug: string,
    input: {orderId: string; orderToken: string; fileId: string} & PrintSpecInput,
  ): Promise<SpecResult> {
    const data = await client.request<unknown>({
      method: 'PUT',
      path: `/api/v1/s/${encodeURIComponent(slug)}/specs`,
      body: input,
    });
    const result = data as Partial<SpecResult> | null;
    if (!result || typeof result.fileId !== 'string' || !Array.isArray(result.pageModes)) {
      throw new TypeError('Specs endpoint returned an invalid payload');
    }
    return result as SpecResult;
  },

  async requestQuote(
    client: ApiClient,
    slug: string,
    input: {
      files: Array<{fileId: string; spec: Omit<PrintSpecInput, 'pageRangeText'> & {pageModes: Array<{page: number; mode: 'color' | 'bw' | 'skip'}>}}>;
      addonIds?: string[];
      urgent?: boolean;
    },
  ): Promise<Quote> {
    // Phase 15.5 live fix: the SaaS quote schema REQUIRES `addonIds` (an
    // array, no default) and `urgent` has a default — sending neither made
    // every production quote request fail validation. Default them at the
    // boundary so callers can keep the optional view.
    const body = {
      files: input.files,
      addonIds: input.addonIds ?? [],
      urgent: input.urgent ?? false,
    };
    const data = await client.post<unknown>(`/api/v1/s/${encodeURIComponent(slug)}/quote`, body);
    const quote = data as Partial<Quote> | null;
    if (!quote || typeof quote.totalPaise !== 'number') {
      throw new TypeError('Quote endpoint returned an invalid payload');
    }
    return quote as Quote;
  },

  /**
   * Place the order. Idempotent on (orderId, orderToken): re-placing an
   * awaiting_payment/queued/payment_submitted order returns the same refs.
   * 409 PRICES_CHANGED surfaces with the fresh quote in error.details.
   */
  async placeOrder(client: ApiClient, slug: string, input: PlaceOrderInput): Promise<PlaceOrderResult> {
    const data = await client.post<unknown>(`/api/v1/s/${encodeURIComponent(slug)}/orders`, input);
    const result = data as Partial<PlaceOrderResult> | null;
    if (!result || typeof result.orderId !== 'string' || typeof result.totalPaise !== 'number') {
      throw new TypeError('Place order returned an invalid payload');
    }
    return result as PlaceOrderResult;
  },

  async checkout(client: ApiClient, orderId: string, orderToken: string): Promise<CheckoutResult> {
    const data = await client.post<unknown>(`/api/v1/orders/${encodeURIComponent(orderId)}/checkout`, undefined, {
      orderToken,
    });
    const result = data as Partial<CheckoutResult> | null;
    if (!result || typeof result.orderId !== 'string' || typeof result.amountPaise !== 'number') {
      throw new TypeError('Checkout returned an invalid payload');
    }
    return result as CheckoutResult;
  },

  /** Submit UPI payment evidence (UTR) — server verifies; shopkeeper confirms. */
  async submitPayment(client: ApiClient, token: string, input: PaymentSubmitInput): Promise<PaymentSubmitResult> {
    const data = await client.post<unknown>(`/api/v1/o/${encodeURIComponent(token)}/payment`, input);
    const result = data as Partial<PaymentSubmitResult> | null;
    if (!result || typeof result.paymentId !== 'string') {
      throw new TypeError('Payment submission returned an invalid payload');
    }
    return result as PaymentSubmitResult;
  },

  async cancelOrder(client: ApiClient, token: string, reason?: string): Promise<void> {
    await client.post<unknown>(`/api/v1/o/${encodeURIComponent(token)}/cancel`, reason ? {reason} : {});
  },

  /** Guest tracking — the 128-bit token in the path IS the credential. */
  async trackOrder(client: ApiClient, token: string): Promise<TrackedOrder> {
    const data = await client.get<unknown>(`/api/v1/o/${encodeURIComponent(token)}`);
    // Phase 15.5 live fix: the SaaS tracking route (orderTracking in
    // src/lib/orders/order-flow.ts) returns a NESTED payload:
    // {order: {...}, shop, files, tasks, upiIntentUrl, payment, events}.
    // The app's TrackedOrder view is the same data flattened — adapt here so
    // the guest tracking screen works against the real backend.
    const payload = data as {
      order?: Partial<TrackedOrder>;
      shop?: TrackedOrder['shop'];
      payment?: TrackedOrder['payment'];
      files?: TrackedOrder['files'];
      events?: TrackedOrder['events'];
    } | null;
    const order = payload?.order;
    if (!order || typeof order.id !== 'string') {
      throw new TypeError('Order tracking returned an invalid payload');
    }
    return {
      ...order,
      shop: payload?.shop ?? null,
      payment: payload?.payment ?? null,
      files: payload?.files ?? [],
      events: payload?.events ?? [],
    } as TrackedOrder;
  },

  async orderTimeline(
    client: ApiClient,
    token: string,
  ): Promise<Array<{id: string; type: string; actorType: string; data?: unknown; createdAt: string}>> {
    const data = await client.get<unknown>(`/api/v1/o/${encodeURIComponent(token)}/timeline`);
    if (!Array.isArray(data)) {
      throw new TypeError('Order timeline returned an invalid payload');
    }
    return data as Array<{id: string; type: string; actorType: string; data?: unknown; createdAt: string}>;
  },
};
