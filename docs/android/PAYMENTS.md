# Payments

## 1. Architecture (implemented)

```
Checkout screen
  1. Fresh server quote        POST /pricing/quote        (re-confirm price)
  2. Create order (idempotent)  POST /orders + Idempotency-Key
  3. Initiate payment          POST /payments/initiate + Idempotency-Key
  4. Open hosted approval URL  (system browser / UPI apps — Linking)
  5. Poll server verification   GET  /payments/{id}/verify   (only trusted source)
  6. Confirmation screen       reads the server order record
```

**The server is the only payment authority.** No payment SDK is embedded;
card data never enters the app; the approval page belongs to the payment
provider. A client-side callback or redirect is *never* treated as proof
of payment — only `GET /payments/{id}/verify` returning `succeeded` is.

## 2. Duplicate-submission protection

- Order creation sends a client-generated `Idempotency-Key` (one key per
  logical checkout attempt) — a retried POST cannot create a second
  order.
- The checkout state machine ignores `start()` while busy.
- `retryPayment` re-initiates payment for the **existing** order and
  never re-creates it.
- App killed mid-payment: the order already exists server-side with
  `paymentStatus: pending`; the consumer resumes from the Orders list
  (Phase 7) or by re-verifying on checkout.

## 3. Honest states (never faked)

| Server verification | Client state shown |
|---|---|
| `succeeded` | Confirmation screen, order confirmed |
| `failed` | Failure card + "Retry payment" (same order) |
| `pending` (after poll budget: 20 × 3s) | **pending-verification** — "still being confirmed", with manual "Check payment status" |
| Network error / timeout | Error state with retry; never success |

## 4. Price-change handling

The quote is re-requested at checkout entry (server-authoritative). If the
server rejects order creation because the quote expired or the price
changed (`validation` error), the checkout surfaces the message and the
consumer returns to the price summary, which re-quotes.

## 5. Security review points

- No card/UPI credentials are stored, logged, or transmitted by the app.
- Payment secrets do not exist client-side; the app holds only the
  session token (AsyncStorage sandbox).
- Logger redaction covers token/payment-sensitive keys.
- The hosted approval URL comes only from the backend over HTTPS.
- Deep-link return (`printelyx://payments/...`) only triggers
  re-verification — it never marks a payment successful by itself.

## 6. Deferred / documented

- Gateway-specific SDK flows (Razorpay/Stripe checkout kits): pending the
  real SaaS payment gateway contract (TD-001); the hosted-URL flow above
  is gateway-agnostic and works with UPI/card/netbanking today.
- Refund initiation and dispute flows surface in the admin module
  (Phase 10) as read-only monitoring.
