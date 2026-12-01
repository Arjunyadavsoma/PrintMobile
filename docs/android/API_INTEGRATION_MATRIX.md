# API Integration Matrix

Every backend interaction of the Android application, in one place.
The Printelyx SaaS backend is **not connected** to this repository
(TD-001), so all rows are **contract-first**: the shapes below are what
the Android client implements and expects. Each row carries a
verification status that must be updated when the SaaS source is
available — until then, no row may be reported as "verified".

Status legend:

- **Contract** — client implements the shape below; not yet verified
  against real backend source.
- **Verified** — shape confirmed against the SaaS repository/endpoint.
- **Planned** — not implemented yet; listed for tracking.

## Conventions (contract v1)

| Concern | Contract |
|---|---|
| Base URL | Configured at runtime; no default hostname is compiled in. |
| Auth | `Authorization: Bearer <accessToken>` on every authenticated call. |
| Content type | `application/json` on requests with bodies; responses are JSON. |
| Errors | Non-2xx: `{ "error": { "code": string, "message": string, "details"?: unknown } }` |
| Idempotency | Mutations safe to repeat send `Idempotency-Key` (client-generated UUID per logical attempt). |
| Timeouts | 15s default; aborts produce `timeout` errors. |
| Retries | `GET` retried once after transient failure (network/timeout/5xx/429); mutations never auto-retried. |
| Pagination | Cursor-based: `?cursor=<opaque>&limit=<1-100>`; response list wrapper `{ items: T[], nextCursor: string \| null }`. |
| Dates | ISO-8601 strings with timezone offset. |

## Authentication

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/auth/sign-in` | POST | none | `{ email, password }` | `Session` | Contract |
| `/auth/sign-up` | POST | none | `{ name, email, password }` | `Session` | Contract |
| `/auth/sign-out` | POST | user | – | `204` | Contract |
| `/auth/session` | GET | user | – | `Session` | Contract |
| `/auth/password-reset/request` | POST | none | `{ email }` | `204` (never reveals account existence) | Contract |
| `/auth/password-reset/complete` | POST | none | `{ token, newPassword }` | `204` | Contract |
| `/auth/email-verification/resend` | POST | user | – | `204` | Contract |

`Session = { user: User, accessToken: string, expiresAt?: string }`
`User = { id, name, email, phone?: string|null, role: 'consumer'|'merchant'|'admin', avatarUrl?: string|null, emailVerified: boolean }`

## Shops (Phase 4)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/shops` | GET | optional | `?query&lat&lng&radiusKm&openNow&services&cursor&limit` | `{ items: Shop[], nextCursor }` | Contract (implemented) |
| `/shops/{shopId}` | GET | optional | – | `Shop` | Contract (implemented) |

`Shop` (as implemented in `src/services/api/shops.ts`): id, name,
imageUrl/coverImages, verified, address, city, location {latitude,
longitude}, phone, email, rating?, openNow?, operatingHours[], services[]
(id, name, basePrice, supportsColor). Reviews endpoints remain **Planned**
until the backend review source is confirmed.

## Documents (Phase 5)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/documents` | POST | user | multipart `file` upload | `Document` (`processing`, `pageCount: null`) | Contract (implemented) |
| `/documents/{documentId}` | GET | user | – | `Document` | Contract (implemented) |
| `/documents/{documentId}` | DELETE | user | – | `204` | Contract (implemented) |

`Document = { id, fileName, sizeBytes, mimeType, status: uploaded|processing|ready|failed, pageCount: number|null, uploadedAt }`.
Page counts are server-verified only — the client never estimates.

## Pricing (Phase 5)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/pricing/quote` | POST | user | `{ shopId, items: [{ documentId, colorMode, colorRanges, bwRanges, paperSize, sides, copies, orientation, pageRange, instructions? }] }` | server-authoritative `Quote` | Contract (implemented) |

`Quote = { id?, currency, lines: [{label, detail?, amount}], subtotal?, taxes: [...], total }`.

## Orders and payments (Phase 6)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/orders` | POST | user | draft order + `Idempotency-Key` | `Order` | Contract (implemented) |
| `/orders` | GET | user | `?status&cursor&limit` | `{ items: Order[], nextCursor }` | Contract (implemented) |
| `/orders/{orderId}` | GET | user | – | `Order` | Contract (implemented) |
| `/orders/{orderId}/cancel` | POST | user | `{reason?}` | `Order` | Contract (implemented) |
| `/payments/initiate` | POST | user | `{ orderId, method }` + `Idempotency-Key` | `PaymentIntent` | Contract (implemented) |
| `/payments/{paymentId}/verify` | GET | user | – | server-verified `PaymentVerification` | Contract (implemented) |

## Notifications (Phase 7)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/notifications` | GET | user | `?cursor&limit` | `{ items: Notification[], nextCursor, unreadCount }` | Contract (implemented) |
| `/notifications/{id}/read` | POST | user | – | `204` | Contract (implemented) |
| `/notifications/read-all` | POST | user | – | `204` | Contract (implemented) |
| `/notifications/preferences` | GET/PATCH | user | preference object | preference object | Contract (implemented) |
| `/notifications/register-device` | POST | user | `{ platform: 'android', token }` | `204` | Contract (implemented; delivery needs FCM credentials) |

## Merchant (Phase 8)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/merchant/dashboard` | GET | merchant | `?date` | `DashboardSummary` | Contract (implemented) |
| `/merchant/orders` | GET | merchant | `?status&cursor&limit` | `{ items: MerchantOrder[], nextCursor }` | Contract (implemented) |
| `/merchant/orders/{id}` | GET | merchant | – | `MerchantOrder` (documents w/ presigned URLs, customer info) | Contract (implemented) |
| `/merchant/orders/{id}/accept` | POST | merchant | – | `MerchantOrder` | Contract (implemented) |
| `/merchant/orders/{id}/reject` | POST | merchant | `{ reason }` | `MerchantOrder` | Contract (implemented) |
| `/merchant/orders/{id}/status` | PATCH | merchant | `{ status: processing\|ready\|completed }` | `MerchantOrder` | Contract (implemented) |
| `/merchant/shop` | GET/PATCH | merchant | shop profile patch | `Shop` | Contract (implemented) |
| `/merchant/pricing` | GET/PATCH | merchant | `{ entries: [{id, price}] }` | `PricingTable` | Contract (implemented) |
| `/merchant/analytics` | GET | merchant | `?from&to` | `Analytics` (verified revenue only) | Contract (implemented) |

## Devices / PrintEXE (Phase 9)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/devices` | GET | merchant | – | `Device[]` (incl. lastSeen, connection state) | Contract (implemented) |
| `/devices/{id}` | GET | merchant | – | `Device` | Contract (implemented) |
| `/devices/{id}/jobs` | GET | merchant | – | `PrintJob[]` (dispatched/acknowledged/printing/completed/failed/uncertain) | Contract (implemented) |
| `/devices/pairing-tokens` | POST | merchant | – | `PairingToken` | Contract (implemented) |

PrintEXE job dispatch (Socket.IO, device-token auth, presigned downloads,
SHA-256 verification) is **not reimplemented** in Android; the app is a
read-only status surface over the REST contract above. Protocol facts
remain *to verify* — see `PRINTEXE_INTEGRATION.md` (TD-005).

## Admin (Phase 10)

| Endpoint | Method | Auth | Request | Response | Status |
|---|---|---|---|---|---|
| `/admin/overview` | GET | admin | – | platform stats + system health | Contract (implemented) |
| `/admin/shops` | GET | admin | `?search&status` | paged shops | Contract (implemented) |
| `/admin/shops/{id}/verification` | PATCH | admin | `{verified}` | `204` | Contract (implemented) |
| `/admin/shops/{id}/suspension` | PATCH | admin | `{suspended}` | `204` | Contract (implemented) |
| `/admin/users` | GET | admin | `?search&role` | paged users | Contract (implemented) |
| `/admin/orders` | GET | admin | `?search` | paged orders | Contract (implemented) |
| `/admin/payments` | GET | admin | `?search` | paged payments | Contract (implemented) |
| `/admin/config` | GET | admin | – | platform config | **Not implemented** — read-only notice screen (no config API exists; documented limitation) |

Authorization is enforced server-side for every admin row; the client's
role check only decides which navigation tree to render.
