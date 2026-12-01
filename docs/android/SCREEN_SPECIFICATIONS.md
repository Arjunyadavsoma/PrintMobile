# Screen Specifications

One specification per screen, grouped by module. Common conventions for
every screen:

- Built on `Screen` (safe areas, scroll, pull-to-refresh where listed),
  `TopAppBar` for headers, design-system components only (no raw ad-hoc
  styles for structure).
- Every data screen implements: **loading** (skeletons/page spinner),
  **empty**, **error** (with retry when retryable), **offline**
  (banner + last-known content) states.
- API dependencies reference `API_INTEGRATION_MATRIX.md` rows; all are
  contract-first until the SaaS backend is connected (TD-001).
- Success criteria are verified in the phase QA pass; anything not
  verifiable in this environment is listed in `KNOWN_LIMITATIONS.md`.

## Module A — Foundation

| # | Screen | Purpose & layout | States | API deps | Success criteria |
|---|---|---|---|---|---|
| A1 | Splash | Brand mark on brand color; routes to onboarding/auth/tabs by session state; never blocks | — (native splash + brief JS gate) | `GET /auth/session` | Routes in <1s warm; correct destination per session |
| A2 | Onboarding | 4-value carousel (discover, upload & configure, pay, track) with progress dots, Skip, Next, Get started | Completes persistently (AsyncStorage flag) | none | Reinstall-first-launch shows onboarding; completed users never see it |
| A3 | Authentication | Sign-in, sign-up, forgot password; email+password fields with validation; Google sign-in button wired when backend OAuth configured | Field validation, loading, invalid-credentials error, network error | `/auth/*` (contract) | Real session tokens only; no error leaks; passwords never logged |
| A4 | Role resolution | Post-auth gate reading session role → consumer tabs / merchant stack / admin stack; consumer default | Unverified-email notice with resend | `GET /auth/session` | Roles route correctly; unauthorized surfaces unreachable |

## Module B — Consumer

| # | Screen | Purpose & layout | States | API deps | Success criteria |
|---|---|---|---|---|---|
| B1 | Consumer Home | Header (logo, location, notifications, avatar); search bar; service categories; nearby shops; recent orders | skeleton, empty (no shops / API unset), error, offline | `GET /shops` (contract) | Real shops only; location denial does not break discovery |
| B2 | Shop Discovery | Search + filter sheet (distance, service, open now, color/B&W); sort; shop cards list; directions deep-link | filters, no-results, location-denied fallback | `GET /shops` (contract) | Filters compose; no fabricated shops/ratings/distances |
| B3 | Shop Details | Cover gallery, name+verified, address, hours, contact, services with pricing table, map container (directions link), order CTA | skeleton, error, shop-unavailable | `GET /shops/{id}`, `/shops/{id}/services` (contract) | Prices only from backend; CTA disabled while shop closed |
| B4 | Document Upload | Native multi-file picker (PDF/images), upload cards with progress, cancel, retry, validation errors, page count once processed | per-file uploading/processing/ready/failed | `POST /documents` (contract) | Real uploads; page counts come from backend; failures surface honestly |
| B5 | Printing Configuration | Color mode (B&W / color / mixed); mixed: page-range builder (from/to, add/remove, overlap+bounds validation); paper size; sides; copies; orientation; instructions | validation errors block proceed | `POST /pricing/quote` (contract) | Invalid ranges rejected client-side AND quoted by server; config survives navigation |
| B6 | Document Preview | Page thumbnails grid, page navigation, zoom; mixed-range summary showing which pages are color vs B&W | loading pages, corrupt-file error, unavailable preview | `GET /documents/{id}` (contract) | No main-thread work for large files; ranges clearly visualized |
| B7 | Price Summary | Line items: pages by type, sides, copies, additional charges, taxes, total; recalc before checkout | recalculating, stale quote notice | `POST /pricing/quote` (contract) | Display-only math; server total is authoritative |
| B8 | Checkout | Shop summary, order summary, pricing breakdown, payment method, T&C acceptance, pay CTA; duplicate-submission guard | initializing, pending, failed, cancelled, verifying | `POST /orders`, `/payments/*` (contract) | Success only after server verification; no double orders (idempotency key) |
| B9 | Order Confirmation | Order reference, status, shop, summary, CTA to tracking; honest pending state if verification pending | confirmed / pending | `GET /orders/{id}` (contract) | Never claims success without verified payment |
| B10 | Order Tracking | Order header, status timeline, last updated, shop contact, document summary, payment info; polling fallback | stale data indicator, offline | `GET /orders/{id}` (contract) | Timeline matches backend lifecycle only |
| B11 | Order History | Tabs: active / completed / cancelled; order cards; search; reorder when supported | empty, error, pagination | `GET /orders` (contract) | Correct filtering; receipts open when backend provides |
| B12 | Notifications | List with read/unread, mark all read; deep links to source; preferences screen | empty, error | `GET /notifications` (contract) | No fabricated events; deep links route correctly |
| B13 | Consumer Profile | Identity card, saved addresses (when supported), order/payment history links, notification settings, privacy/security links, logout, account deletion (when supported) | unverified email banner | `/auth/*` (contract) | Logout clears all local state |
| B14 | Support | FAQ, contact channels, order-scoped issue reporting when supported | static + contract | none / tickets (planned) | Reachable from every consumer surface |

## Module C — Merchant

Steel-blue/blue-violet accents, operational density, destructive actions
in danger tone.

| # | Screen | Purpose & layout | States | API deps | Success criteria |
|---|---|---|---|---|---|
| C1 | Merchant Dashboard | Today's cards: new/pending/processing/ready/completed/rejected counts, verified revenue, device connection summary, shop open/closed | skeleton, empty day, API-unset error | `GET /merchant/dashboard` (contract) | Only verified-transaction revenue shown |
| C2 | Order Queue | Status tabs (all/pending/accepted/processing/ready/completed/rejected/cancelled), order cards with primary action | per-tab empty, error, offline | `GET /merchant/orders` (contract) | Fast triage; actions explicit |
| C3 | Order Details | Customer summary, documents, configuration, price breakdown, payment verification, timeline, actions (accept/reject w/ reason, start/ready/complete) | loading, transition errors | `/merchant/orders/*` (contract) | Transitions validated by backend; other merchants' orders unreachable |
| C4 | Document Management | Secure document list, download status, metadata, retry, temp cleanup notice | download progress/failure | `GET /documents` (contract) | Presigned URLs only; no permanent URLs stored |
| C5 | Printing Queue | Jobs by state (waiting/active/completed/failed/uncertain), device assignment | device-offline, uncertain outcome | `/devices`, PrintEXE status (contract) | Distinguishes dispatched vs device-accepted vs completed |
| C6 | Printer Management | Devices with name, connection state, last seen, capabilities, pairing flow, reconnect guidance | no devices, offline device | `/devices/*` (contract) | No invented remote commands; read-only + pairing |
| C7 | Shop Profile | Editable shop identity: name, description, images, address, GPS, phone, email, hours, holiday schedule, service availability, verification status | validation, saving | `GET/PATCH /merchant/shop` (contract) | Server-side validation respected |
| C8 | Pricing Management | B&W/color per paper size, single/double-sided, finishing options; effective-price preview | validation, saving | `GET/PATCH /merchant/pricing` (contract) | Preview matches backend rules |
| C9 | Merchant Analytics | Order volume, verified revenue, AOV, completed/pending/rejected, date filters, trends | empty range, error | `GET /merchant/analytics` (contract) | No unverified revenue in metrics |
| C10 | Merchant Settings | Shop preferences, notifications, security, account, devices, support, logout | — | `/auth/*` (contract) | Logout clears merchant session |

## Module D — Admin (authorized)

| # | Screen | Purpose & layout | States | API deps | Success criteria |
|---|---|---|---|---|---|
| D1 | Overview | Platform stats: customers, merchants, orders, verified payments, pending disputes, health indicators | skeleton, error | `GET /admin/overview` (contract) | Admin-only, enforced server-side |
| D2 | Shop Administration | Shop list, search, filters, verification/suspension actions, audit trail | empty, confirm destructive | `GET /admin/shops` (contract) | Actions confirmed; audit visible |
| D3 | User Administration | User list, roles, account status | empty | `GET /admin/users` (contract) | Read + status actions only when backend supports |
| D4 | Order Administration | Global orders with filters, status history, payment references | empty | `GET /admin/orders` (contract) | Read-only monitoring |
| D5 | Payments & Disputes | Payment records, refunds, failures, disputes, audit history | empty | `GET /admin/payments` (contract) | Read-only monitoring |
| D6 | System Configuration | Read-only notice until a config API exists (documented limitation) | blocked state | none | Never ships secrets client-side |
