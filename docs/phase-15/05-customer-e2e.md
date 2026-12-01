# Phase 15.5 — Customer Ordering End to End (LIVE-verified)

## Local live-backend bring-up (the environment this was verified in)

1. PostgreSQL 16.4 (Zonky portable binaries, user-mode) on 127.0.0.1:55432.
2. SaaS: `npm install`, `prisma generate`, `prisma db push` (34 tables),
   `next dev -p 3000` with STORAGE_PROVIDER=memory, generated JWT/device/RT
   secrets, `.env` never committed.
3. `npx -y tsx prisma/seed.ts` → 2 shops (ganesh-digital, sai-xerox) with
   owners/operators (`Shop@123`), printers, price rules, 15 orders each.
4. `node tools/local-saas/fix-data.mjs` — documented data-level workarounds
   for three SaaS seed/lifecycle defects (see 07) so the local instance
   behaves as production intends.
5. `LIVE_SAAS_BASE_URL=http://localhost:3000 npm run test:live`
   (serial runner; per-file login cache respects the 20/min auth rate limit).

## The verified golden flow (tests/live/customer-e2e.live.test.ts — 12/12)

Discovery (both seeded shops listed, detail endpoint) → guest upload init
(draft order + 128-bit token + 2 MiB session) → **chunked upload crossing the
2 MiB boundary** (cumulative byte accounting, idempotent re-send of the same
index+checksum → `duplicated: true`, divergent bytes → 409 `CHUNK_CONFLICT`)
→ **server-side page counting** (a real 2-page PDF parsed by pdf-lib server
side — never a client estimate) → specs → **server-authoritative integer-paise
quote** (2 pages × 200 paise A4-BW slab = 400) → idempotent placement
(pickupCode + orderNumber) → **checkout** (UPI deep-link intent + QR, amount
== quote, currency INR) → **token-secure tracking** (wrong token → 404; a
different order's token cannot touch this order's checkout).

Payment flow (tests/live/payment-flow.live.test.ts): submitting a UTR keeps
the payment `SUBMITTED` — the order is **never** marked paid by a client
claim; the OWNER's `confirm-payment` is what sets paidAt + CONFIRMED;
duplicate confirmation is idempotent; a wrong declared amount is rejected.

## Real integration defects found + fixed in the app (this phase)

1. **Critical** — `trackOrder` expected a flat payload; the real route nests
   it (`{order, shop, files, tasks, upiIntentUrl, payment, events}`). Guest
   tracking was completely broken against the real backend. Fixed (adapter)
   + the unit fixture now uses the real nested shape.
2. **Critical** — `requestQuote` omitted the required `addonIds` array —
   every production quote request failed validation. Fixed (boundary
   default `[]`).
3. **High** — `completeUpload` compared the API's UPPER-case statuses
   (`READY`/`FAILED`) case-sensitively against lower-case — a FAILED upload
   would be treated as success. Fixed (normalized at the API boundary).
4. **High** — the merchant screen used `verifyPayment` for UTR-submitted
   orders, which 500s on `payment_submitted`; the designed path is
   `confirmPayment`. Fixed in `MerchantOrderDetailsScreen`.

## Payment-provider note

The verified checkout path uses the SaaS's UPI deep-link adapter (provider
`googlepay` in the registry — upi://pay? intent + QR, no external gateway),
which matches the manual-UTR verification model. A live gateway (PhonePe/
Razorpay) sandbox remains an owner-side credential (RE-05).
