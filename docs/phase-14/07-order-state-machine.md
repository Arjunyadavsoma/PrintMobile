# Phase 14.8 — Order State Machine and Tracking (real SaaS)

Verified against `src/lib/orders/state-machine.ts`,
`src/app/api/v1/o/[token]/**` (route.ts, payment, cancel, timeline).

## The real 13-status machine (all rendered from server values only)

`draft → awaiting_payment → payment_submitted → paid → queued → printing
→ (partially_printed) → ready → collected` with `paid_on_pickup`,
`cancelled`, `failed`, `expired` as real terminal/side states. Legal
transitions are enforced server-side; Android only renders what it receives
(`normalizeOrderStatus` degrades unknown values to `Status unavailable`).

## Tracking (implemented)

- `GET /api/v1/o/[token]` — the 128-bit token in the path IS the credential:
  order (status, totals in paise, pickupCode, urgent, timestamps), shop
  (unmasked phone inside tracking), payment row status, per-file
  {name, status, pageCount, copies, colorMode, pricePaise}, tasks, events.
- Timeline renders OrderEvents (`order_placed`, `payment_submitted`,
  `payment_confirmed`, `order_cancelled`, …) — never a fabricated history.
- Pull-to-refresh + 15 s polling ONLY while the order is in an active state;
  foreground (AppState) refresh; polling stops on terminal states.
- Cancel (`POST /o/[token]/cancel`) offered only in awaiting_payment /
  payment_submitted (server-enforced pre-printing).

## Notifications — the honest state

The SaaS has **no notification HTTP API and no FCM** (verified: no fcm /
firebase-admin / web-push anywhere; realtime is socket.io, web-first).
Android therefore:
- removed the fake notification center backend and preferences screens,
- states clearly on the Alerts tab that alerts live on the Orders tab,
- tracks orders live via polling (the same delivery channel production
  PrintEXE itself uses for jobs — REST, not socket).
Socket.io integration from Android remains possible (auth handshake exists)
but is deferred: production PrintEXE's own field report found the proxy
breaks the socket handshake, so REST polling is the supported path (B-3).
