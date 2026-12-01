# Phase 15.6 — Merchant Integration (LIVE-verified)

## Verified surface (tests/live/merchant-isolation.live.test.ts — all passing)

| Scenario | Result |
|---|---|
| Owner lists their own shop's orders (seeded data) | ✅ live |
| Unauthenticated access to merchant routes rejected | ✅ live (403 at the auth layer) |
| **Owner of shop A reading/starting shop B's order → 404 (invisible, not merely forbidden)** | ✅ live |
| Operator (staff) touching a foreign order → blocked (403) | ✅ live |
| Confirmed payment reflected in the customer's tracking (paidAt + status) | ✅ live |
| Confirmed order produces queued print jobs for the shop | ✅ live |
| **Unpaid orders never reach the print queue** (payment gate) | ✅ live |

## Authorization model (verified from source)

Every `/shops/me/*` route resolves the caller's shop from the JWT
(`withAuth`) and scopes queries by `shopId` — the backend is the only
authorization authority; the app's UI role checks are presentation only.
Cross-shop attempts return 404 (owners) or 403 (staff) — either way no data
crosses shop boundaries.

## Payment confirmation flow fix

The app's merchant order screen called `verify-payment` (the counter-style
path) for UTR-submitted orders, which the SaaS rejects with a 500 on
`payment_submitted` (see 07). The UI now calls `confirm-payment` — the
documented UI-facing path for SUBMITTED payments (operators may confirm;
it is a counter operation).

## Remaining gaps

`startOrder`/`markReady`/`completeOrder` (the manual/counter-printed
lifecycle) were not live-exercised because the SaaS `canTransitionOrder`
crashes on the post-confirmation `queued` status (SaaS finding, see 07) —
the device-driven lifecycle (claim → print → ready) is verified in 07.
