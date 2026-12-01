# Phase 14.1 — Canonical API Contract Matrix

Source of truth: the **SaaS implementation** (`Arjunyadavsoma/printshop-saas` @
`cc43187`). Every row below was read from route handlers and lib code (not
docs). Android consumes via `src/services/api/saas/` — the canonical layer.

## Conventions

| Concern | Contract (verified) |
|---|---|
| Base path | `{origin}/api/...` — versioned group `/api/v1/...` **except** `GET /api/shops/nearby` |
| Envelope | success `{success: true, data, meta?}`; failure `{success: false, error: {code, message, details?}}` |
| Error codes | `VALIDATION_ERROR` 400, `UNAUTHORIZED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `RATE_LIMITED` 429, plus route codes (`PRICES_CHANGED` 409 w/ fresh quote in details, `EMAIL_TAKEN/SLUG_TAKEN`, `FILE_TOO_LARGE` 413, `CHECKSUM_MISMATCH`, `CHUNK_CONFLICT`, `UPLOAD_EXPIRED` 410, `UPLOAD_INCOMPLETE` 409, `JOB_NOT_IN_NEEDS_REVIEW` 409, `ENTITLEMENT_REQUIRED`, `DEVICE_DISABLED`, `STORAGE_UNAVAILABLE`) |
| Auth headers | user/customer: `Authorization: Bearer <JWT>`; per-order guest: `X-Order-Token` (or `?t=`); devices: `Authorization: Bearer <deviceToken>` |
| Tokens | access 900 s; rotating refresh 30 d (jti one-time); JWT HS256 iss/aud `printshop-saas` |
| Roles | `owner \| operator \| staff \| admin` (user space) + `customer` (separate JWT space, Clerk-minted — not available to Android) |
| Pagination | `limit`/`offset` (never cursor); `meta.pagination {limit, offset, total}` or data-level `pagination` |
| Money | integer **paise** (`totalPaise`, `amountPaise`, `pricePaise`…), currency `INR` |
| Dates | ISO-8601 UTC strings |
| Correlation | `x-request-id` echoed/generated server-side |

## Endpoint inventory (canonical)

| Feature | Android calls | Method + path (SaaS-verified) | Status |
|---|---|---|---|
| Auth (user) | `authApi` | `POST /api/v1/auth/login`, `/register`, `/refresh` (rotating), `/logout`, `/forgot-password`, `/reset-password`; `GET /api/v1/me`, `POST /api/v1/me/password`, `GET /api/v1/auth/register/check-slug?slug=` | Implemented (Android) + verified against source |
| Shops (public) | `shopsApi` | `GET /api/v1/shops` (`q, limit, offset`), `GET /api/shops/nearby` (`lat, lng, radius 1\|3\|5\|10\|25, search, openNow, service, sort nearest\|name, page, limit`), `GET /api/v1/shops/[slug]` | Implemented + verified |
| Uploads | `ordersApi` | `POST /api/v1/s/[slug]/uploads/init` (filename, mimeType, sizeBytes → orderId+orderToken+fileId+uploadId+chunkSize 2 MiB); `PUT .../uploads/chunk?uploadId&index&checksum=<sha256hex>` raw bytes; `GET .../uploads/status`; `POST .../uploads/complete` (+wait); `DELETE .../uploads/chunk` | Contract implemented; RN chunk transport lands in Phase 14.5 |
| Specs | `ordersApi` | `PUT /api/v1/s/[slug]/specs` (orderId, orderToken, fileId, pageRangeText, copies 1–100, sides SINGLE\|DOUBLE, pagesPerSheet 1\|2\|4\|6\|9, paperSize, paperType, collate, colorPages[], skipPages[]) → pageModes | Implemented (contract); screen wiring Phase 14.6 |
| Quote | `ordersApi` | `POST /api/v1/s/[slug]/quote` — **stateless** (no quote id/expiry); amounts in paise; recompute at place-time | Implemented (contract); screen wiring Phase 14.6 |
| Place order | `ordersApi` | `POST /api/v1/s/[slug]/orders` (orderId, orderToken, urgent, customerName/Phone, note, clientTotalPaise) → pickupCode + orderNumber; idempotent on existing awaiting_payment refs; 409 `PRICES_CHANGED` | Implemented (contract); Phase 14.7 |
| Checkout | `ordersApi` | `POST /api/v1/orders/[id]/checkout` (X-Order-Token) → amountPaise, provider, `upiUri` (`upi://pay?...` deep link), checkoutUrl, gatewayOrderId, 10-min window | Implemented (contract); Phase 14.7 |
| Payment submit | `ordersApi` | `POST /api/v1/o/[token]/payment` (method upi\|counter_cash\|counter_upi, utr ^\d{12}$ for upi, declaredAmountPaise) → paymentId + SUBMITTED/PENDING; idempotent per order+method | Implemented (contract); Phase 14.7 |
| Guest tracking | `ordersApi` | `GET /api/v1/o/[token]` (token = credential) → order+shop+payment+files+tasks+events; `POST .../cancel`; `GET .../timeline` | Implemented (contract); Phase 14.8 |
| Merchant orders | `merchantApi` | `GET/… /api/v1/shops/me/orders` (`status, limit, offset`) + `[id]`, `/start`, `/print`, `/ready`, `/complete`, `/cancel` (owner), `/verify-payment` (owner), `/confirm-payment`, `/refund` (owner), `/activity`; files `/download`, `/print-url` (owner, 60 s), `/page-count` | Implemented (contract); Phase 14.9 |
| Merchant shop | `merchantApi` | `GET/PATCH /api/v1/shops/me` (owner; editable subset), `GET /api/v1/shops/me/analytics` | Implemented (contract); Phase 14.9 |
| Merchant jobs | `merchantApi` | `GET /api/v1/shops/me/jobs?status=` (12 statuses), `POST /jobs/[jobId]/resolve` (needs_review/uncertain only) | Implemented (contract); Phase 14.9 |
| Devices | `devicesApi` | `GET /api/v1/shops/me/devices` (+`[id]`, PATCH rename/disable, DELETE revoke), `POST .../commands` (refresh_printers\|pause\|resume\|cancel_job\|retry_job\|test_print\|diagnostics), `POST .../rotate-token` | Implemented (contract); Phase 14.10 |
| Pairing | `devicesApi` | `POST /api/v1/companion/pairing/begin` (owner/staff) → 64-hex ticket + `printshop://pair` deep link, 5-min single-use | Implemented (contract); Phase 14.10 |
| Admin | `adminApi` | `GET /api/v1/admin/analytics?date=`, `/audit?limit=`, `/orders` (+`[id]`), `/shops` (+`[id]`) — role `admin` | Implemented (contract); Phase 14.11 |
| Notifications | — | **No HTTP API exists** (no FCM; realtime is socket.io only) | Blocked by design → replaced by polling/refresh (Phase 14.8) |

## Status-value registries (exact strings — never invented client-side)

- **OrderStatus (13):** `draft awaiting_payment payment_submitted paid queued printing partially_printed ready collected paid_on_pickup cancelled failed expired`
- **PaymentStatus (manual):** `PENDING SUBMITTED CONFIRMED REJECTED REFUNDED_NOTE`; **PaymentAttempt:** `created pending paid failed expired`
- **PrintFileStatus:** `uploaded converting ready failed pending needs_review queued printing completed`
- **PageCountSource:** `auto_extracted customer_declared shopkeeper_confirmed placeholder`
- **PrintJobStatus (12):** `queued assigned dispatched received printing spooled printed completed uncertain failed cancelled needs_review`
- **DeviceHealth:** `online stale offline disabled` (stale = heartbeat > 90 s)
- **DeviceCommand statuses:** `requested delivered accepted executing succeeded failed outcome_unknown rejected expired cancelled`

## Idempotency (server-verified mechanisms ONLY)

| Operation | Mechanism (verified) |
|---|---|
| Upload chunks | index + SHA-256 checksum (duplicate index+same bytes = no-op; different bytes = `CHUNK_CONFLICT`) |
| Place order | orderId + orderToken — re-place returns the same refs |
| Checkout | stable `checkout-<orderId>` merchantOrderId + single active attempt |
| Payment submit | existing SUBMITTED/PENDING payment for order+method returned unchanged |
| Job status reports | (taskId, attempt, status) idempotency cache 24 h |
| Pairing ticket | single-use atomic consume |

Android sends **no invented idempotency headers** (the removed
`Idempotency-Key` is not recognized by the SaaS — Phase 14.1 deleted it).

## Versioning & drift control

The SaaS has no API version negotiation beyond the `/v1` prefix. The single
source of truth for the device protocol is `src/lib/contracts/companion.ts`
(CONTRACT_VERSION 1.2) in the SaaS. This matrix is the Android-side mirror;
contract tests in `tests/services/api/saasContract.test.ts` pin paths, request
shapes, headers, and envelope handling. No OpenAPI generation exists in the
SaaS today (documented); if it is added, these tests are the migration point.
