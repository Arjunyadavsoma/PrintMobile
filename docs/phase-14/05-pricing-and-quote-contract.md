# Phase 14.6 — Print Configuration and Pricing (real SaaS)

Verified against `src/app/api/v1/s/[slug]/specs` + `/quote` and
`src/lib/pricing/price-engine.ts`, `src/lib/orders/order-flow.ts`.

## Spec contract (implemented)

`PUT /api/v1/s/[slug]/specs` {orderId, orderToken, fileId,
pageRangeText?, copies 1–100, sides SINGLE|DOUBLE, pagesPerSheet 1|2|4|6|9,
paperSize, paperType (default PLAIN), collate, colorPages[], skipPages[]}
→ server-authoritative `pageModes` ({page, mode: color|bw|skip}).

The Android spec editor offers exactly these fields; mixed color/B&W is
`colorPages` (everything else prints B&W), page skipping is `skipPages`.

## Quote contract

`POST /api/v1/s/[slug]/quote` with `files: [{fileId, spec: {pageModes, copies,
sides, pagesPerSheet, paperSize, paperType, collate}}]` →
{lines[], subtotalPaise | null, addonsPaise, addonsDetail[], urgentPaise,
totalPaise | null, ruleMissing, warnings[], minOrderAdjPaise, minOrderValuePaise}.

- **Stateless quote**: no id, no expiry — pricing is recomputed server-side at
  place time; `PRICES_CHANGED` (409) carries the fresh quote in `error.details`
  and the checkout screen re-quotes and shows the new total before retry.
- All money is **integer paise**; the app never computes or mutates money.
- `ruleMissing` / placeholder page counts block checkout with the server's own
  message.

## Tests

saasContract tests pin the quote path/shape; PRICES_CHANGED keeps the fresh
quote in details; pageModes literals are exhaustively typed.
