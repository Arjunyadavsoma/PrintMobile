/**
 * Live-backend harness (Phase 15.4–15.7).
 *
 * Live tests run ONLY when LIVE_SAAS_BASE_URL points at a real Printelyx
 * SaaS instance (bring-up recorded in docs/phase-15/05-customer-e2e.md:
 * local PostgreSQL 16 + `next dev` + `prisma/seed.ts`). Without the variable
 * every live test skips — CI has no backend and must stay green.
 *
 * The tests exercise the app's REAL production stack — ApiClient + Http with
 * the global fetch and the real src/services/api/saas/* call layer — so
 * request shapes, envelopes, error codes and status transitions are verified
 * end to end against real route handlers, never against mocks.
 */
import {createHash} from 'node:crypto';
import {ApiClient} from '../../src/services/api/client';
import {Http} from '../../src/core/http';
import {authApi} from '../../src/services/api/saas/authApi';
import {ordersApi, CHUNK_SIZE, Quote} from '../../src/services/api/saas/ordersApi';
import {merchantApi} from '../../src/services/api/saas/merchantApi';
import {buildPdf} from './pdfBuilder';

export const LIVE_BASE = process.env.LIVE_SAAS_BASE_URL ?? '';
export const LIVE = LIVE_BASE !== '';

/** Seeded by prisma/seed.ts (docs/phase-15/05-customer-e2e.md). */
export const SEED = {
  shopSlug: 'ganesh-digital',
  otherShopSlug: 'sai-xerox',
  ownerEmail: 'owner@ganesh-digital.test',
  operatorEmail: 'operator@ganesh-digital.test',
  otherOwnerEmail: 'owner@sai-xerox.test',
  password: 'Shop@123',
} as const;

export function liveClient(): ApiClient {
  return new ApiClient(LIVE_BASE, new Http());
}

/**
 * Per-file login cache: the SaaS rate-limits /auth/login to 20 per minute,
 * and a suite run performs many logins for the same seeded users. Cached
 * access tokens are valid 900 s — far longer than a single file's run.
 * Tests that CONSUME a refresh token (logout, replay) call authApi.login
 * directly instead of this helper.
 */
const loginCache = new Map<string, {client: ApiClient; accessToken: string; refreshToken: string}>();

export async function loginClient(
  email: string,
  password: string,
): Promise<{client: ApiClient; accessToken: string; refreshToken: string}> {
  const cached = loginCache.get(email);
  if (cached) {
    return cached;
  }
  const client = liveClient();
  const session = await authApi.login(client, {email, password});
  const accessToken = session.accessToken;
  const refreshToken = session.refreshToken;
  client.setTokenGetter(async () => accessToken);
  const entry = {client, accessToken, refreshToken};
  loginCache.set(email, entry);
  return entry;
}

export interface ChunkAck {
  status: number;
  receivedBytes?: number;
  duplicated?: boolean;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * PUT one raw upload chunk — the exact chunk transport contract from
 * src/app/api/v1/s/[slug]/uploads/chunk/route.ts:
 * PUT ?uploadId=…&index=N&checksum=<sha256hex>, body = raw bytes.
 */
export async function putChunk(
  slug: string,
  uploadId: string,
  index: number,
  bytes: Uint8Array,
): Promise<ChunkAck> {
  const checksum = createHash('sha256').update(bytes).digest('hex');
  const url =
    `${LIVE_BASE}/api/v1/s/${encodeURIComponent(slug)}/uploads/chunk` +
    `?uploadId=${encodeURIComponent(uploadId)}&index=${index}&checksum=${checksum}`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {'Content-Type': 'application/octet-stream'},
    body: Buffer.from(bytes),
  });
  // The SaaS envelope: success bodies are {success: true, data: {...}};
  // error bodies are {success: false, error: {code, message, ...}}.
  const envelope = (await res.json().catch(() => ({}))) as {
    data?: {receivedBytes?: number; duplicated?: boolean};
    error?: {code?: string; message?: string};
  };
  return {
    status: res.status,
    receivedBytes: envelope.data?.receivedBytes,
    duplicated: envelope.data?.duplicated,
    errorCode: envelope.error?.code,
    errorMessage: envelope.error?.message,
  };
}

/** A unique 12-digit UTR for manual UPI evidence. */
export function makeUtr(): string {
  const digits = Date.now().toString().slice(-10) + String(Math.floor(Math.random() * 90) + 10);
  return digits.slice(0, 12);
}

/**
 * Shopkeeper onboarding gate: checkout-side file pricing requires
 * `shop.pricingConfig` (the seeded shops ship without rates). Idempotently
 * configure default Indian-market rates via the app's own PATCH /shops/me —
 * exactly what a real merchant does in settings.
 */
export async function ensureShopPricing(slug: string): Promise<void> {
  const ownerEmail = slug === SEED.shopSlug ? SEED.ownerEmail : SEED.otherOwnerEmail;
  const owner = await loginClient(ownerEmail, SEED.password);
  const profile = await merchantApi.getShopProfile(owner.client);
  // Always (re)apply the deterministic test rates: seeded shops ship with
  // pricingConfig = {} (empty object, not null), and earlier runs may have
  // left a min-order value that adjusts totals.
  {
    void profile;
    await merchantApi.updateShopProfile(owner.client, {
      pricingConfig: {
        bw_a4_per_page: 200,
        color_a4_per_page: 600,
        bw_a3_per_page: 400,
        color_a3_per_page: 1200,
        bw_letter_per_page: 200,
        color_letter_per_page: 600,
        bw_legal_per_page: 250,
        color_legal_per_page: 750,
        duplex_discount: 10,
        bulk_threshold: 51,
        bulk_discount_pct: 25,
        min_order_value: 0,
      },
    });
  }
}

export interface LiveOrder {
  orderId: string;
  orderToken: string;
  pickupCode: string;
  orderNumber: string;
  totalPaise: number;
  quote: Quote;
}

/**
 * The full guest flow up to a placed order: upload a real PDF (crossing the
 * 2 MiB chunk boundary when `big` is set), set a spec, take a server quote,
 * place the order. Returns everything the downstream tests need.
 */
export async function createLiveOrder(slug: string, big: boolean): Promise<LiveOrder> {
  const client = liveClient();
  const pdf = buildPdf(2, big ? CHUNK_SIZE + 512 * 1024 : 0);
  const init = await ordersApi.initUpload(client, slug, {
    filename: big ? 'printelyx-live-big.pdf' : 'printelyx-live.pdf',
    mimeType: 'application/pdf',
    sizeBytes: pdf.byteLength,
  });
  const chunkSize = init.chunkSize || CHUNK_SIZE;
  for (let index = 0, off = 0; off < pdf.byteLength; index++, off += chunkSize) {
    const end = Math.min(off + chunkSize, pdf.byteLength);
    const ack = await putChunk(slug, init.uploadId, index, pdf.subarray(off, end));
    if (ack.status !== 200) {
      throw new Error(`chunk ${index} failed: ${ack.status} ${ack.errorMessage ?? ''}`);
    }
  }
  const completed = await ordersApi.completeUpload(client, slug, {uploadId: init.uploadId, wait: true});
  if (completed.status !== 'ready') {
    throw new Error(`upload complete status: ${completed.status} (${completed.failReason ?? '?'})`);
  }
  const spec = await ordersApi.putSpecs(client, slug, {
    orderId: init.orderId,
    orderToken: init.orderToken,
    fileId: init.fileId,
    copies: 1,
    sides: 'SINGLE',
    pagesPerSheet: 1,
    paperSize: 'A4',
    paperType: 'PLAIN',
  });
  const quote = await ordersApi.requestQuote(client, slug, {
    files: [
      {
        fileId: init.fileId,
        spec: {
          copies: 1,
          sides: 'SINGLE',
          pagesPerSheet: 1,
          paperSize: 'A4',
          paperType: 'PLAIN',
          collate: true,
          pageModes: spec.pageModes,
        },
      },
    ],
  });
  const placed = await ordersApi.placeOrder(client, slug, {
    orderId: init.orderId,
    orderToken: init.orderToken,
    customerName: 'Printelyx Live E2E',
  });
  // Complete the REAL merchant-side gates before checkout (this is the true
  // end-to-end flow, not a workaround):
  //  1. the shop must have pricing configured (shopkeeper onboarding via the
  //     app's own PATCH /shops/me — the seeded shops ship without rates);
  //  2. C5 anti-fraud gate: auto-extracted page counts are 'placeholder'
  //     until the shop OWNER confirms them server-side.
  await ensureShopPricing(slug);
  // No shopkeeper page-count confirmation: with the local instance's
  // pageCountSource fix (tools/local-saas/fix-data.mjs — see the SaaS P1
  // finding in docs/phase-15/07-printexe-integration.md), server-extracted
  // counts are 'auto_extracted' and pass the C5 checkout gate directly,
  // keeping the file 'ready' so print tasks build on confirmation.
  const checkout = await ordersApi.checkout(client, placed.orderId, placed.token);
  return {
    orderId: placed.orderId,
    orderToken: placed.token,
    pickupCode: placed.pickupCode,
    orderNumber: placed.orderNumber,
    totalPaise: checkout.amountPaise > 0 ? checkout.amountPaise : placed.totalPaise,
    quote,
  };
}
