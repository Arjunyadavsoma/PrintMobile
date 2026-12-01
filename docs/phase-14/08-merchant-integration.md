# Phase 14.9 — Merchant Integration (real SaaS)

Verified against `printshop-saas` src/app/api/v1/shops/me/** (routes + lib).

## What the merchant app consumes now

| Surface | Endpoint(s) | Notes |
|---|---|---|
| Dashboard | `GET /api/v1/shops/me/analytics` | verified revenue (paise, latest 200 orders), order counts, byStatus (all 10+ real statuses), popular options, peak hour, 24 h histogram — every number server-computed |
| Order queue | `GET /api/v1/shops/me/orders?status&limit&offset` | real status tabs (awaiting_payment, payment_submitted, paid, printing, ready, all); tokenNumber + orderNumber + pickupCode + urgent flags |
| Order details | `GET /api/v1/shops/me/orders/[id]` (+files) | files with server-verified page counts + paise prices, customer info, payment state |
| Transitions | `POST …/start`, `/print`, `/ready`, `/complete`; `/cancel` + `/verify-payment` (owner-only) | every transition server-validated; invalid ones surface the server's message; manual UPI verification records the reference |
| Shop profile | `GET/PATCH /api/v1/shops/me` (owner) | real editable subset (name/phone/address/description/city/acceptingOrders); acceptingOrders toggle pauses new orders instantly; slug/UPI shown as server-managed |
| Payment events | `GET /api/v1/shops/me/payment-events` | real gateway webhook outcomes with signature validity (replaces the invented pricing-table editor — pricing RULES live in the web dashboard's pricingConfig) |
| Analytics | `GET /api/v1/shops/me/analytics` | same source as the dashboard |

## Authorization (verified server-side)

`withAuth(['owner','staff'])` guards every /shops/me route; cancel +
verify-payment + refunds are owner-only; cross-shop access returns 404.
The client's role is presentation only.

## Honest gaps

- Pricing rules (PriceRule/pricingConfig): managed on the web dashboard —
  no mobile pricing-rule editor exists in the real API, and none is faked.
- Task-level operations (hold/priority/reprint/reroute, printer sync) are
  device-token or operator flows — the Android merchant app keeps
  read + order-level actions only; job resolution ships in Phase 14.10.
