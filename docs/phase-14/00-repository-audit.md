# Phase 14.0 — Repository and Architecture Audit

**Date:** 2026-12-01 · **Auditor scope:** all three repositories, at source level.
**Method:** every claim below was read from actual source (route handlers, lib code, C# client, Prisma schema); contract details were extracted by three parallel deep audits, each citing source files.

## 1. Repository baselines

| Repository | Branch | Commit at audit | Tree | Size |
|---|---|---|---|---|
| `Arjunyadavsoma/PrintMobile` (Android, this repo) | `main` | `afa1138` | clean | RN 0.76.6 app, 113 source files, 130 unit tests |
| `Arjunyadavsoma/printshop-saas` (SaaS) | `main` | `cc43187` | clean | Next.js 16 + React 19 + Prisma 6, 139 API routes, 32 Prisma models |
| `Arjunyadavsoma/PrintEXE` (Windows companion) | `main` | `9742f3d` | clean | C# WPF (.NET), Socket.IO + REST agent, SQLite local queue |

## 2. SaaS architecture (as implemented)

- **Runtime:** Next.js App Router (`src/app/api/**`), zod validation, custom error envelope.
- **Auth:** hand-rolled **JWT HS256** (`src/lib/auth/jwt-auth.adapter.ts`) — access token 900 s, rotating refresh token (jti-replay-protected) 30 d. Two identity spaces:
  - **User JWTs** (roles `owner | operator | staff | admin`; shop-scoped) → merchant/admin routes via `Authorization: Bearer`.
  - **Customer JWTs** (role `customer`, `shopId: null`, minted from Clerk Google sessions on the web via `POST /api/v1/auth/clerk-session/customer`) → `GET /v1/customer/me`, `GET /v1/customer/orders`.
  - **Guest orders** (the default customer flow): per-order 128-bit hex `customerToken`; order access via `X-Order-Token` header, `?t=` param, or the `/api/v1/o/[token]` path.
- **Payments:** integer **paise** everywhere; Razorpay adapter + manual UPI/counter flow (`PENDING|SUBMITTED|CONFIRMED|REJECTED|REFUNDED_NOTE`); PaymentAttempt gateway flow (`created|pending|paid|failed|expired`); checkout returns a UPI intent `upi://pay?...` deep link + Razorpay checkout; payment submission takes a 12-digit UTR and `declaredAmountPaise`; shopkeepers verify via `confirm-payment`/`verify-payment`.
- **Order state machine** (`src/lib/orders/state-machine.ts`): `draft | awaiting_payment | payment_submitted | paid | queued | printing | partially_printed | ready | collected | paid_on_pickup | cancelled | failed | expired`.
- **Uploads:** resumable chunked pipeline — `uploads/init` → raw-bytes `PUT uploads/chunk?uploadId&index&checksum=<sha256>` (2 MiB chunks) → `complete` (+`wait`) → poll; 50 MB/file, 200 MB/order; server-normalizes documents and is the sole page-count authority (`auto_extracted | customer_declared | shopkeeper_confirmed | placeholder`).
- **Realtime:** standalone socket.io mini-service (port 3003 via Caddy `/?XTransformPort=3003`), JWT `auth` handshake, rooms `shop:<shopId>`/`order:<token>`; production PrintEXE actually runs REST polling alongside (socket is an optimization).
- **Devices/PrintEXE:** `PrintAgent` rows authenticate with opaque 64-hex **device tokens** (hash-stored); heartbeat 15 s (offline > 90 s); full REST job protocol (pending → claim(MOBILE) → lease/renew → status → received); pairing via 5-min single-use 64-hex **ticket** + `printshop://pair` deep link; `DeviceCommand` remote commands.
- **Admin:** `/v1/admin/analytics|audit|orders|shops` under `role: 'admin'` JWT (env-seeded admin email/password).
- **Envelope:** `{ success: true, data, meta? }` / `{ success: false, error: { code, message, details? } }`; raw bytes for file downloads/receipts; `x-request-id` on every response.

## 3. PrintEXE architecture (as implemented)

- REST + socket.io client (`SocketIoRealtimeClient.cs`); **HTTP fallback poller always runs** (2 s down / 15 s socket-up) — REST is the actual delivery channel in production.
- Durable local SQLite queue; atomic server-side claim; SHA-256 verified downloads (presigned URLs, 900 s); SumatraPDF silent printing (fallback raw GDI is a placeholder); spooler confirmation tri-state.
- Crash recovery replays in-flight claims; skip-reasons distinguish "previous session" vs "another agent"; uncertain outcomes (`uncertain`, `needs_review`) are never auto-retried — the shopkeeper resolves via `POST /v1/shops/me/jobs/[jobId]/resolve`.
- WiX installer registers `printshop://` and `printshopcompanion://` schemes; deep links pre-fill pairing, never auto-pair.

## 4. PrintMobile (this repository) — existing state and gaps

Existing: RN 0.76.6 + TS strict; design system; consumer/merchant/admin surfaces built against **contract-v1 assumptions**; 130 unit tests; CI green.

**Incompatibilities found against the real SaaS (the core defects to fix):**

| # | Area | PrintMobile assumption (wrong) | Actual SaaS |
|---|---|---|---|
| 1 | Response envelope | error `{error:{code,message}}` at top level; success = raw payload | `{success, data}` / `{success, error}` |
| 2 | Auth | `/auth/sign-in` etc.; roles `consumer\|merchant\|admin`; single token, no refresh | `/api/v1/auth/login` w/ rotating refresh; roles `owner\|operator\|staff\|admin` + separate customer JWT space; guest order-token flow for consumers |
| 3 | Money | string amounts | integer **paise** (`totalPaise` etc.), INR |
| 4 | Shops | `/shops?id` cursor pagination, invented ratings | `/v1/shops` + `/api/shops/nearby` (page/limit, rich shape, `rating: null` always), slug-based |
| 5 | Uploads | single-shot multipart `/documents` | resumable chunked `uploads/init\|chunk\|complete` + server processing statuses |
| 6 | Config/specs | `/pricing/quote` with ranges; `mixed` BW/color | `PUT /s/[slug]/specs` (`colorPages[]`, `skipPages[]`, `pagesPerSheet`…), stateless quote |
| 7 | Orders | `/orders` + idempotency-key creation, statuses incl. `processing\|rejected` | `/s/[slug]/orders` place (orderId+orderToken), real 13-status machine, `X-Order-Token` access |
| 8 | Payments | hosted approval URL + verify polling | checkout → UPI intent deep link + UTR submission + gateway verify endpoints |
| 9 | Notifications | `/notifications` API + preferences | **No notification HTTP API exists**; realtime = socket.io; consumer tracking = `/o/[token]` |
| 10 | Devices | invented `/devices` + pairing-tokens | `shops/me/devices*` + ticket pairing (`companion/pairing/begin`), commands, rotate-token |
| 11 | Merchant | invented `/merchant/*` shapes | `/v1/shops/me/*` real shapes (start/ready/complete/cancel/verify-payment/refund, queue, jobs) |
| 12 | Admin | invented `/admin/*` shapes | real `/v1/admin/*` shapes |

**Discovery:** the SaaS repo also contains `android-app/` — a **Capacitor wrapper of the customer web app** (camera upload, UPI, notifications) maintained inside the SaaS repo. It is a separate product surface from PrintMobile (the full native app); this phase keeps both (no deletion), and PrintMobile remains the native app per ADR-001.

## 5. Feature inventory ownership (dependency graph)

```
                    ┌──────────────────────────────────────────┐
                    │ printshop-saas (owns ALL business rules) │
                    │  auth/JWT · shops · chunked uploads ·     │
                    │  page-count pipeline · price engine ·      │
                    │  order state machine · UPI/Razorpay ·     │
                    │  socket.io realtime · device protocol ·   │
                    │  admin analytics · audit log              │
                    └───────▲───────────────────────▲───────────┘
                            │ REST (Bearer JWT)    │ REST (device token) + socket.io
              PrintMobile ──┘                      └── PrintEXE (C#)
              (user identity: owner/staff/admin     (device identity: PrintAgent token)
               guest customer order-tokens)          claims jobs, prints, reports status
```

- **Auth/session:** SaaS owns. Android consumes.
- **Page counts & pricing:** SaaS owns (Android never computes money).
- **Payment truth:** SaaS + gateway webhooks. Android only submits evidence (UTR) and displays verified state.
- **Print lifecycle:** SaaS owns states; PrintEXE executes; Android merchant displays + issues allowed commands.
- **Pairing:** SaaS mints tickets; PrintEXE consumes; Android displays ticket + deep link.

## 6. Missing capabilities / blockers found

| # | Finding | Impact | Disposition |
|---|---|---|---|
| B-1 | No customer email/password registration in SaaS (register creates an **owner** + shop) | Android consumer must use the guest order-token flow; signed-in history needs Clerk integration | Guest flow implemented; Clerk not integrated (documented blocker) |
| B-2 | No notification HTTP API or FCM in SaaS | No push; notification center screens have no backend | Replaced by realtime-driven refresh + honest empty states; documented |
| B-3 | Socket.io served via Caddy port-transform `/?XTransformPort=3003` | RN socket client may face the same proxy-handshake issue production PrintEXE hit | REST polling is the supported path (as production PrintEXE does); documented |
| B-4 | Chunked upload needs raw file bytes + SHA-256 in RN | New native module dependency `react-native-fs` | Added in Phase 14.5 |
| B-5 | Razorpay hosted checkout from RN | `checkoutUrl`/`upiUri` opened via Linking; gateway verify is server-side | Implemented via deep links; sandbox verification is a release blocker (credentials) |

## 7. Production blockers (pre-release)

RE-03 signing secrets · RE-04 no FCM (confirmed: none in SaaS) · RE-05 gateway sandbox verification · backend staging URL for integration testing.

**Exit criteria check:** all three repositories inspected at source level; integration baseline documented. Proceeding to Phase 14.1 (canonical contract + Android API layer rewrite).
