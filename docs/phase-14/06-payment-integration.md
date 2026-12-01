# Phase 14.7 — Checkout and Payment (real SaaS)

Verified against `src/app/api/v1/s/[slug]/orders`, `src/app/api/v1/orders/[id]/checkout`,
`src/app/api/v1/o/[token]/payment`, `src/lib/orders/order-flow.ts` (submitPayment).

## The real flow (implemented)

1. **Place order** `POST /api/v1/s/[slug]/orders` {orderId, orderToken,
   customerName?, customerPhone?, note?, clientTotalPaise} →
   {orderId, token, pickupCode, orderNumber, totalPaise, pricesChanged: false}.
   Idempotent on the existing order refs; 409 `PRICES_CHANGED` → re-quote.
2. **Checkout** `POST /api/v1/orders/[id]/checkout` (X-Order-Token) →
   {amountPaise, currency, provider, `upiUri` (upi://pay deep link), checkoutUrl,
   expiresAt} — a 10-minute payment window with a stable `checkout-<orderId>`
   merchant id (server-side idempotency).
3. Android opens the UPI intent via Linking (user's real UPI app).
4. **Submit evidence** `POST /api/v1/o/[token]/payment` {method: 'upi',
   utr: 12 digits, declaredAmountPaise} → paymentId + `SUBMITTED`.
   Idempotent on an existing SUBMITTED/PENDING row; UTR duplicates across
   orders are rejected by the server.
5. **Verification is server-side**: the shopkeeper confirms (confirm-payment /
   verify-payment) or the gateway webhook flips the attempt. The app NEVER
   treats a return from the UPI app as payment success — the submitted state
   is shown as exactly that.

## Duplicate-submission protection (verified mechanisms only)

- Place: orderId+orderToken re-place returns identical refs.
- Checkout: single active attempt per order (partial unique index).
- Payment: existing SUBMITTED payment row returned unchanged.
- No client-invented idempotency headers.

## Failure handling

- Cancelled/expired orders surface the server's own messages.
- Expired payment windows tell the user to place a new order.
- All failures keep the retry affordance that is actually safe (re-quote,
  re-checkout — never duplicate payment).

## Blocked / documented

- Razorpay hosted checkout (publishableKey + gatewayOrderId surfaces exist in
  the checkout response): used when the gateway is configured server-side;
  sandbox verification requires gateway credentials (RE-05).
- counter_cash / counter_upi payment modes exist in the contract; the Android
  UI submits the `upi` path (the primary mode for customer-initiated payment).
